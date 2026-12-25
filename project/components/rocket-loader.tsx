import { UiPair } from "./ui-text";

/** Shared editorial open-book page-turning loader; pure CSS without timers or assets. */
export function RocketLoader({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`rocket-loader${compact ? " rocket-loader--compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="folio-loader" aria-hidden="true">
        <span className="folio-loader__cover" />
        <span className="folio-loader__page folio-loader__page--left">
          <i />
          <i />
          <i />
        </span>
        <span className="folio-loader__page folio-loader__page--right">
          <i />
          <i />
          <i />
        </span>
        <span className="folio-loader__leaf folio-loader__leaf--1">
          <i />
          <i />
        </span>
        <span className="folio-loader__leaf folio-loader__leaf--2">
          <i />
          <i />
        </span>
        <span className="folio-loader__leaf folio-loader__leaf--3">
          <i />
          <i />
        </span>
        <span className="folio-loader__spine" />
      </div>
      <div className="rocket-loader__caption">
        <UiPair zh="加载中" en="Loading" />
      </div>
    </div>
  );
}
