"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

import { sx } from "../components/search/search-classes";
import { MedalLegend } from "../components/results/medal-figures";
import { rankBadgeClass } from "../components/results/results-classes";
import { organizationMedals } from "../lib/medals";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  allResults,
  availableYears,
  buildFilterOptions,
  computeStats,
  distanceNote,
  filterResults,
  getDatasetSummary,
  paginate,
  parseQueryFilters,
  parseYear,
  raceDistance,
  sortForIndex,
  type FiltersResponse,
  type Pagination,
  type QueryFilters,
  type ResultRecord,
  type StatPoint
} from "../lib/results-data";
import { searchHeadState, type SearchHeadState } from "../lib/search-meta";
import { siteUrl } from "../lib/site-url";

const DATASET_SUMMARY = getDatasetSummary();
const PER_PAGE_OPTIONS = ["25", "50", "100", "200"];

// チャート配色(docs/design-rules.md §6「図」): 主系列は青1色、副系列は灰青、グリッドとラベルは灰。
// 値は globals.css の --primary / --primary-soft / --surface-soft / --meta と同じ
const CHART_BLUE = "#1d5fbf";
const CHART_GREY = "#b9c7dc";
const CHART_GRID = "#eef1f5";
const CHART_LABEL = "#6f6f6f";
const CHART_TICK = { fontSize: 11, fill: CHART_LABEL } as const;
const CHART_TOOLTIP_STYLE = {
  borderRadius: 0,
  border: "1px solid #dcdcdc",
  boxShadow: "none",
  fontSize: 12,
  padding: "8px 10px"
} as const;

type Result = ResultRecord;
type ActiveFilterChip = { key: string; text: string; onClear: () => void };
type FilterOptionsResponse = FiltersResponse;

const EMPTY_FILTER_OPTIONS: FilterOptionsResponse = {
  years: availableYears(),
  genders: [],
  affiliation_types: [],
  competition_categories: [],
  final_groups: [],
  competitions: [],
  events: [],
  organizations: []
};

// 競漕記録の慣例表記 m:ss.cc（例 6:12.08）
function formatSecondsToTime(totalSeconds: number): string {
  const safeSeconds = Number.isFinite(totalSeconds) ? totalSeconds : 0;
  let minutes = Math.floor(safeSeconds / 60);
  let seconds = Math.floor(safeSeconds % 60);
  let centiseconds = Math.round((safeSeconds - Math.floor(safeSeconds)) * 100);
  if (centiseconds >= 100) {
    centiseconds -= 100;
    seconds += 1;
  }
  if (seconds >= 60) {
    seconds -= 60;
    minutes += 1;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}.${centiseconds.toString().padStart(2, "0")}`;
}

function formatSecondsForAxis(totalSeconds: number): string {
  const safeSeconds = Number.isFinite(totalSeconds) ? totalSeconds : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = Math.floor(safeSeconds % 60);
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

type WrappedXAxisTickProps = {
  x?: number;
  y?: number;
  payload?: { value?: string };
};

// 適用中の値が選択肢リストから漏れても、セレクト表示が勝手に「すべて」へ戻らないよう
// 現在値を選択肢の先頭に補う（チップとセレクトの表示不整合を防ぐ）
function withCurrentOption(options: string[], current: string): string[] {
  if (!current || options.includes(current)) return options;
  return [current, ...options];
}

// 多い順の8件と、8件目と同じ数なのに図に入らなかった件数
function topEight<T extends { value: number }>(rows: T[]): { top: T[]; tied: number } {
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, 8);
  const last = top[top.length - 1];
  return { top, tied: last ? sorted.slice(8).filter((row) => row.value === last.value).length : 0 };
}

function truncateLabel(label: string, maxChars = 6): string {
  if (label.length <= maxChars) return label;
  return `${label.slice(0, maxChars)}…`;
}

function renderWrappedXAxisTick({ x = 0, y = 0, payload }: WrappedXAxisTickProps) {
  const label = truncateLabel(String(payload?.value ?? ""), 6);
  const chars = Array.from(label);

  return (
    <text x={x} y={y} textAnchor="middle" fill={CHART_LABEL} fontSize={11} dominantBaseline="hanging">
      {chars.map((char, index) => (
        <tspan key={`${char}-${index}`} x={x} dy={index === 0 ? 8 : 11}>
          {char}
        </tspan>
      ))}
    </text>
  );
}

// <head> の link/meta をクライアントで差し替える(静的HTMLには /search の既定値が入っている)。
// 値が同じなら触らない(MutationObserver から呼ばれるため、無駄な変更でループさせない)
function syncHeadElement(selector: string, attribute: "href" | "content", create: () => HTMLElement, value: string | null) {
  // Next が後から同じ要素を追加してくることがある(canonical が2つ並ぶと検索エンジンは両方無視する)ので、
  // 1つ目だけ残して重複は消す
  const [existing, ...duplicates] = Array.from(document.head.querySelectorAll<HTMLElement>(selector));
  duplicates.forEach((element) => element.remove());
  if (value === null) {
    existing?.remove();
    return;
  }
  if (existing?.getAttribute(attribute) === value) return;
  const element = existing ?? create();
  element.setAttribute(attribute, value);
  if (!existing) document.head.appendChild(element);
}

function applySearchHead(head: SearchHeadState) {
  const title = `${head.title} | レガッタナビ`;
  if (document.title !== title) document.title = title;
  syncHeadElement(
    'link[rel="canonical"]',
    "href",
    () => {
      const link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      return link;
    },
    head.canonical ? `${siteUrl}${head.canonical}` : null
  );
  // layout の metadata が <meta name="robots" content="index, follow"> を出すので、その要素を書き換える
  syncHeadElement(
    'meta[name="robots"]',
    "content",
    () => {
      const meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      return meta;
    },
    head.noindex ? "noindex, follow" : "index, follow"
  );
}

export default function SearchPage() {
  // URL のクエリから初期状態を復元する(共有リンク・ブックマーク・リロード対応)
  const searchParams = useSearchParams();
  const initial = useMemo(() => parseQueryFilters(new URLSearchParams(searchParams.toString())), [searchParams]);
  const initialPage = Math.max(Number(searchParams.get("page") ?? 1) || 1, 1);
  const rawPerPage = searchParams.get("per_page") ?? "50";
  const initialPerPage = PER_PAGE_OPTIONS.includes(rawPerPage) ? rawPerPage : "50";

  // 年ごとの JSON をブラウザで読み込む。年フィルタがあればその年だけ、無ければ全年
  const [dataset, setDataset] = useState<{ key: string; rows: Result[] } | null>(null);

  const [q, setQ] = useState(initial.q ?? "");
  const [year, setYear] = useState(initial.year ?? "");
  const [gender, setGender] = useState(initial.gender ?? "");
  const [affiliationType, setAffiliationType] = useState(initial.affiliation_type ?? "");
  const [event, setEvent] = useState(initial.event ?? "");
  const [finalGroup, setFinalGroup] = useState(initial.final_group ?? "");
  const [competition, setCompetition] = useState(initial.competition ?? "");
  const [competitionCategory, setCompetitionCategory] = useState(initial.competition_category ?? "");
  const [organization, setOrganization] = useState(initial.organization ?? "");
  const [organizationSearch, setOrganizationSearch] = useState(initial.organization ?? "");
  const [organizationMenuOpen, setOrganizationMenuOpen] = useState(false);
  const [chartsExpanded, setChartsExpanded] = useState(false);
  const [rank, setRank] = useState(initial.rank ?? "");
  const [page, setPage] = useState(initialPage);
  const [perPage, setPerPage] = useState(initialPerPage);
  const [pageInput, setPageInput] = useState(initialPage.toString());
  const organizationGoldChartRef = useRef<HTMLDivElement | null>(null);
  const organizationMedalChartRef = useRef<HTMLDivElement | null>(null);
  const winnerTrendChartRef = useRef<HTMLDivElement | null>(null);
  const [organizationGoldChartWidth, setOrganizationGoldChartWidth] = useState(0);
  const [organizationMedalChartWidth, setOrganizationMedalChartWidth] = useState(0);
  const [winnerTrendChartWidth, setWinnerTrendChartWidth] = useState(0);
  const lastAnalyticsSnapshotRef = useRef("");
  const searchExecutionStorageKey = "rowingapi_search_execution_keys_v1";

  const rankOptions = useMemo(() => Array.from({ length: 8 }, (_, index) => `${index + 1}`), []);
  const organizationBarChartHeight = 260;

  const filters = useMemo<QueryFilters>(
    () => ({
      q: q || undefined,
      year: year || undefined,
      gender: gender || undefined,
      affiliation_type: affiliationType || undefined,
      event: event || undefined,
      final_group: finalGroup || undefined,
      competition: competition || undefined,
      competition_category: competitionCategory || undefined,
      organization: organization || undefined,
      rank: rank || undefined
    }),
    [affiliationType, competition, competitionCategory, event, finalGroup, gender, organization, q, rank, year]
  );

  const baseQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (year) params.set("year", year);
    if (gender) params.set("gender", gender);
    if (affiliationType) params.set("affiliation_type", affiliationType);
    if (event) params.set("event", event);
    if (finalGroup) params.set("final_group", finalGroup);
    if (competition) params.set("competition", competition);
    if (competitionCategory) params.set("competition_category", competitionCategory);
    if (organization) params.set("organization", organization);
    if (rank) params.set("rank", rank);
    return params.toString();
  }, [affiliationType, competition, competitionCategory, event, finalGroup, gender, organization, q, rank, year]);

  // 初期値はURLから復元した状態と一致している（ページリセット判定に使う）
  const lastFiltersSnapshotRef = useRef(baseQuery);

  // 読み込む年の集合をキーにする。収録外の年が指定されたときは全年を読み、絞り込みで0件にする
  const datasetKey = parseYear(year) ? year : "all";
  useEffect(() => {
    let cancelled = false;
    allResults(datasetKey === "all" ? undefined : { year: datasetKey }, { includeShortCourse: true })
      .then((rows) => {
        if (!cancelled) setDataset({ key: datasetKey, rows });
      })
      .catch((error) => {
        console.error(error);
      });
    return () => {
      cancelled = true;
    };
  }, [datasetKey]);

  // 読み込み済みデータが現在の年と食い違う間は「読み込み中」。前の結果は薄く表示する(従来の「更新中」表示と同じ)
  const loading = dataset === null || dataset.key !== datasetKey;
  const isRefreshing = loading;
  const sourceRows = useMemo(() => dataset?.rows ?? [], [dataset]);

  const filtered = useMemo(() => filterResults(sourceRows, filters), [filters, sourceRows]);
  const ordered = useMemo(() => sortForIndex(filtered), [filtered]);
  const payload = useMemo(() => paginate(ordered, String(page), perPage), [ordered, page, perPage]);
  const results: Result[] = payload.data;
  const pagination: Pagination = payload.pagination;

  // 合計の多い順に、優勝(青)と 2〜3位(灰青)を積み上げる
  const medalRows = useMemo(() => organizationMedals(filtered), [filtered]);
  const { top: topOrganizationMedals, tied: tiedMedals } = useMemo(
    () =>
      topEight(
        medalRows.map((row) => ({
          label: row.organization,
          gold: row.gold,
          others: row.others,
          value: row.gold + row.others
        }))
      ),
    [medalRows]
  );
  const { top: topOrganizationGolds, tied: tiedGolds } = useMemo(
    () =>
      topEight(medalRows.filter((row) => row.gold > 0).map((row) => ({ label: row.organization, value: row.gold }))),
    [medalRows]
  );
  const winnerTrend = useMemo<StatPoint[]>(
    () => (event ? computeStats(filtered, "winner_time_trend") : []),
    [event, filtered]
  );

  // セレクトの選択肢は q と順位を除いた条件から作る(従来の /filters API と同じ条件)
  const filterOptions = useMemo<FilterOptionsResponse>(() => {
    if (dataset === null) return EMPTY_FILTER_OPTIONS;
    return buildFilterOptions(
      sourceRows,
      {
        year: filters.year,
        gender: filters.gender,
        affiliation_type: filters.affiliation_type,
        competition: filters.competition,
        competition_category: filters.competition_category,
        event: filters.event,
        final_group: filters.final_group,
        organization: filters.organization
      },
      availableYears()
    );
  }, [dataset, filters, sourceRows]);

  const genderTabOptions = useMemo(() => {
    const options = new Set(["男子", "女子"]);
    filterOptions.genders
      .filter((value) => value === "男子" || value === "女子")
      .forEach((value) => options.add(value));
    return ["", ...Array.from(options)];
  }, [filterOptions.genders]);

  // title / canonical / robots を従来のサーバー側 metadata と同じ規則で同期する。
  // Next は静的 HTML の metadata を hydration 後にもう一度 <head> へ流し込む(ストリーミング metadata)ため、
  // 一度書き換えるだけでは既定値に戻される。<head> の変化を監視して、変わるたびに同じ値を当て直す
  useEffect(() => {
    if (typeof document === "undefined" || isRefreshing) return;
    const head = searchHeadState(filters, availableYears(), filtered);
    const apply = () => applySearchHead(head);
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [filtered, filters, isRefreshing]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateChartWidths = () => {
      setOrganizationGoldChartWidth(Math.floor(organizationGoldChartRef.current?.clientWidth ?? 0));
      setOrganizationMedalChartWidth(Math.floor(organizationMedalChartRef.current?.clientWidth ?? 0));
      setWinnerTrendChartWidth(Math.floor(winnerTrendChartRef.current?.clientWidth ?? 0));
    };

    updateChartWidths();

    const observers: ResizeObserver[] = [];
    const observe = (element: HTMLDivElement | null) => {
      if (!element || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => {
        updateChartWidths();
      });
      observer.observe(element);
      observers.push(observer);
    };

    observe(organizationGoldChartRef.current);
    observe(organizationMedalChartRef.current);
    observe(winnerTrendChartRef.current);

    window.addEventListener("resize", updateChartWidths);
    window.addEventListener("orientationchange", updateChartWidths);

    return () => {
      observers.forEach((observer) => observer.disconnect());
      window.removeEventListener("resize", updateChartWidths);
      window.removeEventListener("orientationchange", updateChartWidths);
    };
    // 優勝タイム推移カードは種目選択時のみマウント、チャート群はモバイルで
    // 折りたたみからの表示切替があるため、どちらの変化でも幅を再計測する
    // （display:none→表示の遷移ではResizeObserverの発火が保証されない）
  }, [event, chartsExpanded]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof navigator === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    const refreshKey = "sw-refresh-once-v1";

    const clearStaleCaches = async () => {
      try {
        if ("caches" in window) {
          const cacheKeys = await caches.keys();
          await Promise.all(cacheKeys.map((cacheKey) => caches.delete(cacheKey)));
        }
      } catch (error) {
        console.error(error);
      }
    };

    const unregisterWorkers = async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        if (registrations.length === 0) return;
        await Promise.all(registrations.map((registration) => registration.unregister()));
        await clearStaleCaches();

        if (!sessionStorage.getItem(refreshKey)) {
          sessionStorage.setItem(refreshKey, "1");
          window.location.reload();
        }
      } catch (error) {
        console.error(error);
      }
    };

    unregisterWorkers();
  }, []);

  // フィルタが実際に変わったときだけ1ページ目へ戻す。「初回はスキップ」方式だと
  // dev(StrictMode)のエフェクト二重実行でURL復元したページ番号が消えるため、
  // スナップショット比較で判定する
  useEffect(() => {
    if (baseQuery === lastFiltersSnapshotRef.current) return;
    lastFiltersSnapshotRef.current = baseQuery;
    setPage(1);
  }, [baseQuery]);

  // フィルタ状態をURLへ反映する（共有リンク・ブックマーク・リロード対応）
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(baseQuery);
    if (page > 1) params.set("page", String(page));
    if (perPage !== "50") params.set("per_page", perPage);
    const query = params.toString();
    const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [baseQuery, page, perPage]);

  // ページ番号が変わったらジャンプ入力欄を追従させる。effect 内の setState は
  // react-hooks/set-state-in-effect に抵触するため、レンダー中に前回値と比較して更新する
  // (https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes)
  const [syncedPage, setSyncedPage] = useState(page);
  if (syncedPage !== page) {
    setSyncedPage(page);
    setPageInput(page.toString());
  }

  const clearFilters = () => {
    setQ("");
    setYear("");
    setGender("");
    setAffiliationType("");
    setEvent("");
    setFinalGroup("");
    setCompetition("");
    setCompetitionCategory("");
    setOrganization("");
    setOrganizationSearch("");
    setOrganizationMenuOpen(false);
    setRank("");
    setPage(1);
    emitFilterEvents("clear_filters", "all");
  };

  const activeFilters = useMemo(() => {
    const chips: ActiveFilterChip[] = [];
    if (year) chips.push({ key: "year", text: `年: ${year}`, onClear: () => setYear("") });
    if (gender) chips.push({ key: "gender", text: `性別: ${gender}`, onClear: () => setGender("") });
    if (affiliationType) {
      chips.push({ key: "affiliationType", text: `団体区分: ${affiliationType}`, onClear: () => setAffiliationType("") });
    }
    if (competition) chips.push({ key: "competition", text: `大会: ${competition}`, onClear: () => setCompetition("") });
    if (competitionCategory) {
      chips.push({
        key: "competitionCategory",
        text: `大会カテゴリ: ${competitionCategory}`,
        onClear: () => setCompetitionCategory("")
      });
    }
    if (event) chips.push({ key: "event", text: `種目: ${event}`, onClear: () => setEvent("") });
    if (finalGroup) chips.push({ key: "finalGroup", text: `Final: ${finalGroup}`, onClear: () => setFinalGroup("") });
    if (organization) {
      chips.push({
        key: "organization",
        text: `団体: ${organization}`,
        onClear: () => {
          setOrganization("");
          setOrganizationSearch("");
        }
      });
    }
    if (rank) chips.push({ key: "rank", text: `順位: ${rank}`, onClear: () => setRank("") });
    if (q) chips.push({ key: "q", text: `検索: ${q}`, onClear: () => setQ("") });
    return chips;
  }, [affiliationType, competition, competitionCategory, event, finalGroup, gender, organization, q, rank, year]);

  const pageStart = pagination.total_count === 0 ? 0 : (pagination.page - 1) * pagination.per_page + 1;
  const pageEnd = pagination.total_count === 0 ? 0 : pageStart + results.length - 1;
  const filteredOrganizations = useMemo(() => {
    const keyword = organizationSearch.trim().toLowerCase();
    const options = filterOptions.organizations;
    if (!keyword) return options;
    return options.filter((option) => option.toLowerCase().includes(keyword));
  }, [filterOptions.organizations, organizationSearch]);
  const pageNumbers = useMemo(() => {
    const total = pagination.total_pages;
    const current = pagination.page;
    if (total <= 0) return [] as number[];

    const pages = new Set<number>();
    pages.add(1);
    pages.add(total);
    for (let value = current - 2; value <= current + 2; value += 1) {
      if (value >= 1 && value <= total) pages.add(value);
    }

    return Array.from(pages).sort((a, b) => a - b);
  }, [pagination.page, pagination.total_pages]);

  const goToPage = (nextPage: number) => {
    if (pagination.total_pages <= 0) return;
    const clamped = Math.min(Math.max(nextPage, 1), pagination.total_pages);
    setPage(clamped);
  };

  const chooseOrganization = (value: string) => {
    setOrganization(value);
    setOrganizationSearch(value);
    setOrganizationMenuOpen(false);
    setPage(1);
    emitFilterEvents("organization", value);
  };

  const noResultMessage = useMemo(() => {
    if (results.length > 0) return "";
    if (activeFilters.length === 0) return "No data";
    return "現在のフィルタ条件では該当データがありません。条件を一部解除してください。";
  }, [activeFilters.length, results.length]);
  const showChartLoading = isRefreshing || loading;
  // 1点だけの折れ線は推移として意味がないため、2点以上でのみチャートを描画する
  const winnerTrendHasData = Boolean(event && winnerTrend.length > 1);
  const winnerTrendSingle = event && winnerTrend.length === 1 ? winnerTrend[0] : null;
  const northStarValue = results.length;

  const emitAnalyticsEvent = (eventName: string, params: Record<string, string | number | boolean>) => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("rowingapi_analytics_event", {
        detail: {
          event_name: eventName,
          ...params
        }
      })
    );
  };

  const emitFilterInteraction = (filterName: string, filterValue: string) => {
    emitAnalyticsEvent("filter_interaction", {
      filter_name: filterName,
      filter_value: filterValue,
      page_path: "/"
    });
  };

  const emitFilterApply = (filterName: string, filterValue: string) => {
    emitAnalyticsEvent("filter_apply", {
      filter_name: filterName,
      filter_value: filterValue,
      page_path: "/"
    });
  };

  const emitFilterEvents = (filterName: string, filterValue: string) => {
    emitFilterInteraction(filterName, filterValue);
    emitFilterApply(filterName, filterValue);
  };

  useEffect(() => {
    if (loading || isRefreshing) return;
    const snapshot = JSON.stringify({
      query: baseQuery,
      page,
      perPage,
      totalCount: pagination.total_count,
      activeFilterCount: activeFilters.length
    });
    if (snapshot === lastAnalyticsSnapshotRef.current) return;
    lastAnalyticsSnapshotRef.current = snapshot;

    emitAnalyticsEvent("search_results_loaded", {
      result_count: pagination.total_count,
      page,
      per_page: Number(perPage),
      active_filter_count: activeFilters.length,
      has_event_filter: Boolean(event),
      north_star_weekly_search_execution: northStarValue,
      search_context: activeFilters.length > 0 ? "filtered" : "initial"
    });

    if (activeFilters.length > 0 && page === 1) {
      const executionKey = baseQuery || "__all__";
      let shouldSendExecution = true;
      try {
        const raw = sessionStorage.getItem(searchExecutionStorageKey);
        const keys = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
        if (keys.has(executionKey)) {
          shouldSendExecution = false;
        } else {
          keys.add(executionKey);
          sessionStorage.setItem(searchExecutionStorageKey, JSON.stringify(Array.from(keys)));
        }
      } catch {
        shouldSendExecution = true;
      }

      if (shouldSendExecution) {
        emitAnalyticsEvent("search_execution", {
          result_count: pagination.total_count,
          active_filter_count: activeFilters.length,
          has_event_filter: Boolean(event),
          page_path: "/"
        });
      }
    }

    if (pagination.total_count === 0) {
      emitAnalyticsEvent("no_data_view", {
        active_filter_count: activeFilters.length,
        has_event_filter: Boolean(event)
      });
    }
  }, [activeFilters.length, baseQuery, event, isRefreshing, loading, northStarValue, page, pagination.total_count, perPage]);

  const shouldShowFilterGuide = activeFilters.length === 0;

  const applyLatestYearFilter = () => {
    if (filterOptions.years.length === 0) return;
    const latestYear = Math.max(...filterOptions.years);
    setYear(String(latestYear));
    emitFilterEvents("quick_filter", "latest_year");
  };

  return (
    <main className="site-container">
      <header className="hero">
        <div>
          <h1>ローイング記録検索</h1>
          <ul className={sx.heroStats} aria-label="収録データの概要">
            <li>
              <strong className={sx.heroStatValue}>{DATASET_SUMMARY.totalCount.toLocaleString()}</strong>レース収録
            </li>
            <li>
              <strong className={sx.heroStatValue}>
                {DATASET_SUMMARY.minYear}–{DATASET_SUMMARY.maxYear}
              </strong>
              年
            </li>
            <li>
              <strong className={sx.heroStatValue}>
                全日本級{DATASET_SUMMARY.competitionCategoryCount}大会・インターハイ
              </strong>
            </li>
          </ul>
        </div>
      </header>

      <section className={sx.panel}>
        <section className={sx.genderTabs} aria-label="性別フィルタ">
          {genderTabOptions.map((option) => {
            const label = option === "" ? "すべて" : option;
            const active = gender === option;
            return (
              <button
                key={label}
                type="button"
                className={active ? sx.genderTabActive : sx.genderTabIdle}
                onClick={() => {
                  setGender(option);
                  // 新しい性別と矛盾する種目フィルタは残しても0件になるだけなので自動解除する
                  if (option && event && !event.startsWith(option)) {
                    setEvent("");
                  }
                  emitFilterEvents("gender", option);
                }}
                data-testid={`gender-tab-${label}`}
                data-ga-filter-action="gender"
                data-ga-filter-value={option}
                aria-pressed={active}
              >
                {label}
              </button>
            );
          })}
        </section>

        <section className={sx.filters}>
          <div>
            <div className={sx.filterRow} aria-label="主要フィルター">
            <select
              className={year ? sx.selectActive : sx.select}
              data-testid="year-select"
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                emitFilterEvents("year", e.target.value);
              }}
              aria-label="年"
              data-ga-filter="year"
            >
              <option value="">年(すべて)</option>
              {filterOptions.years.map((option) => (
                <option key={option} value={option.toString()}>
                  {option}
                </option>
              ))}
            </select>

            <select
              className={competitionCategory ? sx.selectActive : sx.select}
              data-testid="competition-category-select"
              value={competitionCategory}
              onChange={(e) => {
                setCompetitionCategory(e.target.value);
                emitFilterEvents("competition_category", e.target.value);
              }}
              aria-label="大会カテゴリ"
              data-ga-filter="competition_category"
            >
              <option value="">カテゴリ(すべて)</option>
              {withCurrentOption(filterOptions.competition_categories, competitionCategory).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <select
              className={competition ? sx.selectActive : sx.select}
              data-testid="competition-select"
              value={competition}
              onChange={(e) => {
                setCompetition(e.target.value);
                emitFilterEvents("competition", e.target.value);
              }}
              aria-label="大会名"
              data-ga-filter="competition"
            >
              <option value="">大会名(すべて)</option>
              {withCurrentOption(filterOptions.competitions, competition).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <select
              className={event ? sx.selectActive : sx.select}
              data-testid="event-select"
              value={event}
              onChange={(e) => {
                setEvent(e.target.value);
                emitFilterEvents("event", e.target.value);
              }}
              aria-label="種目"
              data-ga-filter="event"
            >
              <option value="">種目(すべて)</option>
              {withCurrentOption(filterOptions.events, event).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            </div>
          </div>

          <div className={sx.filterRowSecondary} aria-label="詳細フィルター">
            <select
              className={finalGroup ? sx.selectActive : sx.select}
              data-testid="final-group-select"
              value={finalGroup}
              onChange={(e) => {
                setFinalGroup(e.target.value);
                emitFilterEvents("final_group", e.target.value);
              }}
              aria-label="Final"
              data-ga-filter="final_group"
            >
              <option value="">Final(すべて)</option>
              {withCurrentOption(filterOptions.final_groups, finalGroup).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <select
              className={rank ? sx.selectActive : sx.select}
              data-testid="rank-select"
              value={rank}
              onChange={(e) => {
                setRank(e.target.value);
                emitFilterEvents("rank", e.target.value);
              }}
              aria-label="順位"
              data-ga-filter="rank"
            >
              <option value="">順位(すべて)</option>
              {rankOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <div className={organizationMenuOpen ? sx.comboboxOpen : sx.combobox}>
              <input
                className={organization ? sx.controlActive : sx.control}
                data-testid="organization-combobox-input"
                value={organizationSearch}
                onFocus={() => setOrganizationMenuOpen(true)}
                onBlur={() => window.setTimeout(() => setOrganizationMenuOpen(false), 120)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setOrganizationMenuOpen(false);
                  }
                  if (e.key === "Enter" && organizationMenuOpen && filteredOrganizations.length > 0) {
                    e.preventDefault();
                    chooseOrganization(filteredOrganizations[0]);
                  }
                }}
                onChange={(e) => {
                  const value = e.target.value;
                  setOrganizationSearch(value);
                  setOrganization("");
                  setPage(1);
                  setOrganizationMenuOpen(true);
                  emitFilterInteraction("organization_search", value);
                }}
                placeholder="団体を検索して選択"
                aria-label="団体"
                data-ga-filter="organization_search"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={organizationMenuOpen}
                aria-controls="organization-listbox"
              />
              {organizationMenuOpen && (
                <div
                  id="organization-listbox"
                  role="listbox"
                  className={sx.comboboxMenu}
                  data-testid="organization-combobox-menu"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={!organization}
                    className={!organization ? sx.comboboxOptionActive : sx.comboboxOption}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setOrganization("");
                      setOrganizationSearch("");
                      setOrganizationMenuOpen(false);
                      setPage(1);
                      emitFilterEvents("organization", "");
                    }}
                  >
                    団体(すべて)
                  </button>
                  {filteredOrganizations.map((option) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={organization === option}
                      data-testid={`organization-option-${option}`}
                      className={organization === option ? sx.comboboxOptionActive : sx.comboboxOption}
                      key={option}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => chooseOrganization(option)}
                    >
                      {option}
                    </button>
                  ))}
                  {filteredOrganizations.length === 0 && (
                    <div className={sx.comboboxNoMatch} data-testid="organization-no-match">
                      該当する団体がありません
                    </div>
                  )}
                </div>
              )}
              {!organizationMenuOpen && organizationSearch && !organization && (
                <p className={sx.comboboxHint} role="status">
                  団体は候補から選択すると絞り込みに適用されます
                </p>
              )}
            </div>

            <select
              className={affiliationType ? sx.selectActive : sx.select}
              data-testid="affiliation-type-select"
              value={affiliationType}
              onChange={(e) => {
                setAffiliationType(e.target.value);
                emitFilterEvents("affiliation_type", e.target.value);
              }}
              aria-label="団体区分"
              data-ga-filter="affiliation_type"
            >
              <option value="">団体区分(すべて)</option>
              {withCurrentOption(filterOptions.affiliation_types, affiliationType).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </section>

        <div className={sx.filterActions}>
          {activeFilters.length === 0 ? null : pagination.total_count === 0 && !loading && !isRefreshing ? (
            <p className={sx.noMatch} role="status">
              該当する記録がありません。条件を減らしてください。
            </p>
          ) : (
            <a className={sx.resultsJump} href="#results" data-testid="results-jump">
              該当 {pagination.total_count.toLocaleString()}件の結果へ移動 ↓
            </a>
          )}
          <button type="button" className={sx.filterActionBtn} onClick={clearFilters} data-ga-filter-action="clear_filters" data-ga-filter-value="all">
            フィルタをクリア
          </button>
        </div>

        <div className={sx.chips}>
          {activeFilters.length === 0 ? (
            <span className={sx.chipEmpty}>フィルタ未指定</span>
          ) : (
            activeFilters.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className={sx.chipClearable}
                onClick={() => {
                  chip.onClear();
                  emitFilterEvents("clear_filter_chip", chip.key);
                }}
                data-ga-filter-action="clear_filter_chip"
                data-ga-filter-value={chip.key}
              >
                <span>{chip.text}</span>
                <span className={sx.chipClear} aria-hidden="true">
                  ×
                </span>
              </button>
            ))
          )}
        </div>
      </section>

      {shouldShowFilterGuide && (
        <section className={sx.guide} aria-live="polite">
          <h2 className={sx.guideTitle}>まずは条件を1つ選んで検索を始めましょう</h2>
          <p className={sx.guideText}>おすすめ: 年、Final、種目の順で絞り込むと目的の結果に早く到達できます。</p>
          <div className={sx.guideActions}>
            <button
              type="button"
              className={sx.guideBtn}
              onClick={applyLatestYearFilter}
              disabled={filterOptions.years.length === 0}
              data-ga-filter-action="quick_filter"
              data-ga-filter-value="latest_year"
            >
              最新年を選択
            </button>
            <button
              type="button"
              className={sx.guideBtn}
              onClick={() => {
                setFinalGroup("Final A");
                emitFilterEvents("quick_filter", "final_a");
              }}
              data-ga-filter-action="quick_filter"
              data-ga-filter-value="final_a"
            >
              Final Aのみ
            </button>
            <button
              type="button"
              className={sx.guideBtn}
              onClick={() => {
                setCompetitionCategory("全日本大学選手権");
                emitFilterEvents("quick_filter", "all_japan_university");
              }}
              data-ga-filter-action="quick_filter"
              data-ga-filter-value="all_japan_university"
            >
              全日本大学選手権
            </button>
          </div>
        </section>
      )}

      <div className={sx.chartsToggleWrap}>
        <button
          type="button"
          className={sx.chartsToggle}
          aria-expanded={chartsExpanded}
          onClick={() => setChartsExpanded((prev) => !prev)}
        >
          {chartsExpanded ? "グラフを閉じる ▲" : "グラフを見る（メダル数・優勝タイム推移） ▼"}
        </button>
      </div>

      <section className={`${sx.cards}${isRefreshing ? " opacity-70" : ""}${chartsExpanded ? "" : " max-[768px]:hidden"}`}>
        <article className={sx.chartCard} data-ga-event="chart_interaction" data-ga-label="organization_medals_chart" data-ga-location="/">
          <div className={sx.chartCardHead}>
            <h2 className={sx.chartCardTitle}>団体別メダル数(上位8団体)</h2>
            <MedalLegend />
          </div>
          <div className={sx.chartWrap} ref={organizationMedalChartRef} style={{ height: organizationBarChartHeight }}>
            {topOrganizationMedals.length > 0 && organizationMedalChartWidth > 0 ? (
              <BarChart
                width={organizationMedalChartWidth}
                height={organizationBarChartHeight}
                data={topOrganizationMedals}
                layout="horizontal"
                margin={{ top: 22, left: 0, right: 10, bottom: 34 }}
              >
                <CartesianGrid vertical={false} stroke={CHART_GRID} />
                <XAxis type="category" dataKey="label" interval={0} height={52} tick={renderWrappedXAxisTick} />
                <YAxis type="number" allowDecimals={false} width={40} tick={CHART_TICK} tickMargin={2} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value, name) => [`${value}個`, name]}
                  labelFormatter={(label) => `団体: ${label}`}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <Bar isAnimationActive={false} dataKey="gold" name="優勝" stackId="medals" fill={CHART_BLUE} />
                <Bar isAnimationActive={false} dataKey="others" name="2〜3位" stackId="medals" fill={CHART_GREY}>
                  <LabelList dataKey="value" position="top" fontSize={11} fill={CHART_LABEL} />
                </Bar>
              </BarChart>
            ) : !showChartLoading ? (
              <div className={sx.chartEmpty}>No data</div>
            ) : null}
            {showChartLoading ? (
              <div className={sx.chartLoading} role="status" aria-live="polite">
                <span className={sx.chartSpinner} aria-hidden="true" />
                <span>Loading...</span>
              </div>
            ) : null}
          </div>
          {tiedMedals > 0 ? <p className={sx.chartTiedNote}>8番目と同じ数の団体が、ほかに{tiedMedals}ある</p> : null}
        </article>

        <article className={sx.chartCard} data-ga-event="chart_interaction" data-ga-label="organization_golds_chart" data-ga-location="/">
          <div className={sx.chartCardHead}>
            <h2 className={sx.chartCardTitle}>団体別の優勝回数(上位8団体)</h2>
            <span className={sx.chartCardCaption}>Final A 1位</span>
          </div>
          <div className={sx.chartWrap} ref={organizationGoldChartRef} style={{ height: organizationBarChartHeight }}>
            {topOrganizationGolds.length > 0 && organizationGoldChartWidth > 0 ? (
              <BarChart
                width={organizationGoldChartWidth}
                height={organizationBarChartHeight}
                data={topOrganizationGolds}
                layout="horizontal"
                margin={{ top: 22, left: 0, right: 10, bottom: 34 }}
              >
                <CartesianGrid vertical={false} stroke={CHART_GRID} />
                <XAxis type="category" dataKey="label" interval={0} height={52} tick={renderWrappedXAxisTick} />
                <YAxis type="number" allowDecimals={false} width={40} tick={CHART_TICK} tickMargin={2} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => [`${value}回`, "優勝"]}
                  labelFormatter={(label) => `団体: ${label}`}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <Bar isAnimationActive={false} dataKey="value" fill={CHART_BLUE}>
                  <LabelList dataKey="value" position="top" fontSize={11} fill={CHART_LABEL} />
                </Bar>
              </BarChart>
            ) : !showChartLoading ? (
              <div className={sx.chartEmpty}>No data</div>
            ) : null}
            {showChartLoading ? (
              <div className={sx.chartLoading} role="status" aria-live="polite">
                <span className={sx.chartSpinner} aria-hidden="true" />
                <span>Loading...</span>
              </div>
            ) : null}
          </div>
          {tiedGolds > 0 ? <p className={sx.chartTiedNote}>8番目と同じ回数の団体が、ほかに{tiedGolds}ある</p> : null}
        </article>

        {/* 種目未選択時は大きな空状態が一等地を占有するだけなのでカードごと出さない */}
        {event && (
        <article className={sx.winnerTrendCard} data-ga-event="chart_interaction" data-ga-label="winner_trend_chart" data-ga-location="/">
          <div className={sx.chartCardHead}>
            <h2 className={sx.chartCardTitle}>優勝タイム推移</h2>
            <span className={sx.chartCardCaption}>{event}</span>
          </div>
          <div className={winnerTrendHasData ? sx.winnerTrendWrap : sx.winnerTrendWrapNoData} ref={winnerTrendChartRef}>
            {winnerTrendHasData ? (
              winnerTrendChartWidth > 0 ? (
                <LineChart width={winnerTrendChartWidth} height={260} data={winnerTrend}>
                  <CartesianGrid vertical={false} stroke={CHART_GRID} />
                  <XAxis dataKey="label" tick={CHART_TICK} tickLine={false} />
                  {/* タイム差が読めるようY軸は0起点にせずデータ範囲へフィットさせる */}
                  <YAxis tickFormatter={formatSecondsForAxis} domain={["dataMin - 5", "dataMax + 5"]} tick={CHART_TICK} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => formatSecondsToTime(Number(value))} contentStyle={CHART_TOOLTIP_STYLE} />
                  <Line isAnimationActive={false} type="monotone" dataKey="value" stroke={CHART_BLUE} strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: CHART_BLUE }} activeDot={{ r: 5 }} />
                </LineChart>
              ) : null
            ) : winnerTrendSingle ? (
              <div className={`${sx.chartEmpty} ${sx.chartEmptyNoData} ${sx.chartSinglePoint}`}>
                <p className={sx.singlePointValue}>
                  {winnerTrendSingle.label}年の優勝タイム(平均): <strong className={sx.singlePointStrong}>{formatSecondsToTime(winnerTrendSingle.value)}</strong>
                </p>
                <p className={sx.singlePointHint}>年フィルタを解除すると、年ごとの推移を表示できます</p>
              </div>
            ) : (
              <div className={`${sx.chartEmpty} ${sx.chartEmptyNoData}`}>{event ? "No data" : "種目を選択してください (No data)"}</div>
            )}
            {showChartLoading ? (
              <div className={sx.chartLoading} role="status" aria-live="polite">
                <span className={sx.chartSpinner} aria-hidden="true" />
                <span>Loading...</span>
              </div>
            ) : null}
          </div>
        </article>
        )}

      </section>

      <section id="results" className={`${sx.tableCard}${isRefreshing ? " opacity-70" : ""}`}>
        <div className={sx.tableHead}>
          <h2 className={sx.tableTitle}>
            検索結果 ({pagination.total_count}件){" "}
            {pagination.total_count > 0 ? ` ${pageStart}-${pageEnd}件を表示` : ""}
          </h2>
          <label className={sx.perPage}>
            <span className={sx.perPageLabel}>表示件数</span>
            <select
              className={sx.perPageSelect}
              data-testid="per-page-select"
              value={perPage}
              onChange={(e) => {
                setPerPage(e.target.value);
                setPage(1);
              }}
              aria-label="1ページ件数"
            >
              <option value="25">25件/ページ</option>
              <option value="50">50件/ページ</option>
              <option value="100">100件/ページ</option>
              <option value="200">200件/ページ</option>
            </select>
          </label>
        </div>
        <div className={sx.tableScroll}>
          <table>
            <thead>
              <tr>
                <th className={`${sx.th} ${sx.colYear}`}>年</th>
                <th className={`${sx.th} ${sx.colCompetition}`}>大会</th>
                <th className={`${sx.th} ${sx.colEvent}`}>種目</th>
                <th className={`${sx.th} ${sx.colFinal}`}>Final</th>
                <th className={`${sx.th} ${sx.colCrew}`}>クルー</th>
                <th className={`${sx.th} ${sx.colOrganization}`}>団体</th>
                <th className={`${sx.th} ${sx.colRank}`}>順位</th>
                <th className={`${sx.th} ${sx.colTime}`}>タイム</th>
              </tr>
            </thead>
            <tbody>
              {results.length === 0 ? (
                <tr>
                  <td className={sx.tableEmpty} colSpan={8}>
                    <div className={sx.emptyResults}>
                      <p className={sx.emptyResultsText}>{noResultMessage}</p>
                      {activeFilters.length > 0 && (
                        <button type="button" className={sx.emptyResultsBtn} onClick={clearFilters}>
                          フィルタをクリアして再検索
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                results.map((row) => (
                  <tr key={row.id} className={sx.tr} data-ga-event="result_open" data-ga-label={`${row.year}_${row.event_name}`} data-ga-location="/">
                    <td className={`${sx.colYear} ${sx.tdHover}`}>{row.year}</td>
                    <td className={`${sx.colCompetition} ${sx.tdHover}`} title={row.competition_name}>
                      <div className={sx.cellClamp}>{row.competition_name}</div>
                    </td>
                    <td className={`${sx.colEvent} ${sx.tdHover}`} title={row.event_name}>
                      <div className={sx.cellClamp}>{row.event_name}</div>
                    </td>
                    <td className={`${sx.colFinal} ${sx.tdHover}`}>{row.final_group}</td>
                    <td className={`${sx.colCrew} ${sx.tdHover}`} title={row.crew_name}>
                      <div className={sx.cellEllipsis}>{row.crew_name}</div>
                    </td>
                    <td className={`${sx.colOrganization} ${sx.tdHover}`} title={row.organization}>
                      <div className={sx.cellEllipsis}>{row.organization}</div>
                    </td>
                    <td className={`${sx.colRank} ${sx.tdHover}`}>
                      <span className={rankBadgeClass(row.rank, row.final_group)}>{row.rank}</span>
                    </td>
                    <td className={`${sx.colTime} ${sx.tdHover}`}>
                      {row.time_display}
                      {distanceNote(row) ? <span className={sx.timeNote}>{raceDistance(row)}m</span> : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={sx.mobileCards} aria-label="検索結果（モバイル表示）">
          {results.length === 0 ? (
            <div className={sx.resultCardEmpty}>
              <div className={sx.emptyResults}>
                <p className={sx.emptyResultsText}>{noResultMessage}</p>
                {activeFilters.length > 0 && (
                  <button type="button" className={sx.emptyResultsBtn} onClick={clearFilters}>
                    フィルタをクリアして再検索
                  </button>
                )}
              </div>
            </div>
          ) : (
            results.map((row) => (
              <article className={sx.resultCard} key={`mobile-${row.id}`} data-ga-event="result_open" data-ga-label={`${row.year}_${row.event_name}`} data-ga-location="/">
                <header className={sx.resultCardHead}>
                  <span className={sx.resultCardTag}>{row.year}</span>
                  <span className={sx.resultCardTag}>{row.final_group}</span>
                  <span className={`ml-auto ${rankBadgeClass(row.rank, row.final_group)}`}>{row.rank}</span>
                </header>
                <p className={sx.resultCardEvent}>{row.event_name}</p>
                <p className={sx.resultCardCompetition} title={row.competition_name}>
                  {row.competition_name}
                </p>
                <dl className={sx.resultCardMeta}>
                  <div className={sx.resultCardMetaRow}>
                    <dt className={sx.resultCardMetaDt}>クルー</dt>
                    <dd className={sx.resultCardMetaDd}>{row.crew_name}</dd>
                  </div>
                  {/* 団体名クルー（大学等）はクルーと同一値なので二重表示しない */}
                  {row.organization !== row.crew_name && (
                    <div className={sx.resultCardMetaRow}>
                      <dt className={sx.resultCardMetaDt}>団体</dt>
                      <dd className={sx.resultCardMetaDd}>{row.organization}</dd>
                    </div>
                  )}
                  <div className={sx.resultCardMetaRow}>
                    <dt className={sx.resultCardMetaDt}>タイム</dt>
                    <dd className={sx.resultCardMetaDd}>
                      {row.time_display}
                      {distanceNote(row)}
                    </dd>
                  </div>
                </dl>
              </article>
            ))
          )}
        </div>

        <div className={sx.pagination}>
          <button type="button" className={sx.pagBtn} disabled={pagination.page <= 1 || loading} onClick={() => goToPage(1)}>
            先頭
          </button>
          <button type="button" className={sx.pagBtn} disabled={pagination.page <= 1 || loading} onClick={() => goToPage(pagination.page - 1)}>
            前へ
          </button>

          <nav className={sx.pagPages} aria-label="ページ番号">
            {pagination.total_pages <= 0 ? (
              <span className={sx.pagEmpty}>0 / 0</span>
            ) : (
              pageNumbers.map((pageNumber, index) => {
                const previous = index > 0 ? pageNumbers[index - 1] : null;
                const showEllipsis = previous !== null && pageNumber - previous > 1;

                return (
                  <span key={`page-${pageNumber}`}>
                    {showEllipsis ? <span className={sx.pagEllipsis}>…</span> : null}
                    <button
                      type="button"
                      className={pageNumber === pagination.page ? sx.pageNumActive : sx.pageNum}
                      aria-current={pageNumber === pagination.page ? "page" : undefined}
                      onClick={() => goToPage(pageNumber)}
                      disabled={loading}
                    >
                      {pageNumber}
                    </button>
                  </span>
                );
              })
            )}
          </nav>

          <button
            type="button"
            className={sx.pagBtn}
            disabled={pagination.total_pages === 0 || pagination.page >= pagination.total_pages || loading}
            onClick={() => goToPage(pagination.page + 1)}
          >
            次へ
          </button>
          <button
            type="button"
            className={sx.pagBtn}
            disabled={pagination.total_pages === 0 || pagination.page >= pagination.total_pages || loading}
            onClick={() => goToPage(pagination.total_pages)}
          >
            末尾
          </button>

          <form
            className={sx.pagJump}
            onSubmit={(event) => {
              event.preventDefault();
              const parsed = Number(pageInput);
              if (!Number.isFinite(parsed)) return;
              goToPage(parsed);
            }}
          >
            <label htmlFor="page-jump-input" className={sx.pagJumpLabel}>移動</label>
            <input
              id="page-jump-input"
              className={sx.pagJumpInput}
              type="number"
              min={1}
              max={Math.max(1, pagination.total_pages)}
              value={pageInput}
              onChange={(event) => setPageInput(event.target.value)}
            />
            <button type="submit" className={sx.pagBtn} disabled={loading || pagination.total_pages <= 0}>
              Go
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
