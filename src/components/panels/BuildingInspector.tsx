import { useSolarStore } from '../../store/useSolarStore';
import { useBuildingSwitch } from '../../store/useBuildingSwitch';
import { useChosen } from '../../store/usePlanChoices';
import { useLanguage } from '../../i18n/useLanguage';
import { SIMULATION_ASSUMPTIONS } from '../../config/assumptions';
import { isColonyHouse } from '../../data/colony';
import { describeRoof, localizeBuildingName } from '../../i18n/localize';
import { getRoofAreaM2 } from '../../simulation/roofShape';
import type { Building } from '../../types';
import { Building2, Box, CheckCircle2 } from 'lucide-react';
import { SavedPlans } from './SavedPlans';

const roofArea = (building: Building) => Math.round(getRoofAreaM2(building) * 10) / 10;

/** Building choice with a one-line roof summary. Works when nothing is selected yet. */
export function BuildingPicker({ error }: { error: string | null }) {
  const { t } = useLanguage();
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const buildings = useSolarStore((s) => s.buildings);
  const requestBuildingSwitch = useBuildingSwitch((s) => s.request);
  const chosen = useChosen().building;
  const building = chosen ? buildings.find((b) => b.id === selectedBuildingId) : undefined;

  return (
    <div data-tour="building" className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="planner-building" className="text-xs font-semibold text-secondary flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-info" />
          {t.planner.building}
        </label>
        <SavedPlans />
      </div>
      <select
        id="planner-building"
        value={building?.id ?? ''}
        onChange={(e) => e.target.value && requestBuildingSwitch(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? 'planner-building-error' : undefined}
        className={`w-full px-3 py-2.5 bg-surface-1 border rounded-xl text-sm text-primary font-medium focus:outline-none focus:border-sky-500 cursor-pointer ${
          error ? 'border-red-500' : 'border-control'
        }`}
      >
        {!building && <option value="">{t.planner.chooseBuilding}</option>}
        {[false, true].map((houses) => (
          <optgroup key={String(houses)} label={houses ? t.colony.houses : t.colony.buildings}>
            {buildings.filter((b) => isColonyHouse(b) === houses).map((b) => (
              <option key={b.id} value={b.id}>
                {houses ? `${localizeBuildingName(b, t)} · ${t.colony.roofs[b.roofType]}` : localizeBuildingName(b, t)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {error && (
        <p id="planner-building-error" role="alert" className="text-xs text-danger">{error}</p>
      )}
      {building && (
        <p data-testid="building-facts" className="text-xs text-secondary tabular-nums">
          {t.colony.roof} <strong className="text-primary">{describeRoof(building, t)}</strong>
          {' · '}
          {t.visual.roofArea} <strong className="text-primary">{roofArea(building)} m²</strong>
          {' · '}
          {t.visual.obstacles} <strong className="text-primary">{building.roofObstacles.length}</strong>
        </p>
      )}
      <p className="text-xs text-muted">{t.visual.samples}</p>
    </div>
  );
}

/** Full roof geometry and obstacle list, shown under Advanced settings. */
export function BuildingDetails() {
  const { t } = useLanguage();
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const buildings = useSolarStore((s) => s.buildings);
  const chosen = useChosen().building;
  const building = buildings.find((b) => b.id === selectedBuildingId);

  if (!building || !chosen) return null;

  const roofAreaM2 = roofArea(building);
  const roofAreaSqFt = Math.round(roofAreaM2 * SIMULATION_ASSUMPTIONS.sqMetersToSqFeet);

  return (
    <div className="space-y-4">
      <div className="text-xs font-semibold text-secondary">{t.planner.roofDetails}</div>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full shrink-0 border border-white/20"
            style={{ backgroundColor: building.color || '#55667b' }}
          />
          <h3 className="text-sm font-bold text-white tracking-tight">{localizeBuildingName(building, t)}</h3>
          <span className="text-xs tabular-nums px-2 py-0.5 rounded bg-sky-500/10 text-info border border-sky-500/20">
            {t.planner.buildingTypes[building.type] ?? building.type}
          </span>
        </div>
        <p className="text-xs text-secondary leading-relaxed">{t.planner.buildingDescriptions[building.id] ?? building.description ?? describeRoof(building, t)}</p>
      </div>

      {/* Read-Only Geometry Constants */}
      <div className="p-3.5 rounded-xl bg-surface-1/60 border border-default space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-secondary">
          <span className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-info" />
            {t.buildingInspector.dimensions}
          </span>
          <span className="text-xs tabular-nums text-success/90 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            {t.buildingInspector.fixedGeometry}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-lg bg-bg border border-default/80">
            <div className="text-xs text-secondary uppercase tabular-nums">{t.buildingInspector.widthX}</div>
            <div className="text-sm font-bold text-primary tabular-nums mt-0.5">{building.width} m</div>
          </div>
          <div className="p-2 rounded-lg bg-bg border border-default/80">
            <div className="text-xs text-secondary uppercase tabular-nums">{t.buildingInspector.lengthZ}</div>
            <div className="text-sm font-bold text-primary tabular-nums mt-0.5">{building.length} m</div>
          </div>
          <div className="p-2 rounded-lg bg-bg border border-default/80">
            <div className="text-xs text-secondary uppercase tabular-nums">{t.buildingInspector.heightY}</div>
            <div className="text-sm font-bold text-primary tabular-nums mt-0.5">{building.height} m</div>
          </div>
        </div>

        {/* Total Roof Area Display */}
        <div className="pt-2 border-t border-default/80 flex items-center justify-between">
          <div>
            <div className="text-xs text-secondary">{t.buildingInspector.roofArea}</div>
            <div className="text-sm font-bold text-primary tabular-nums">
              {roofAreaM2} m²
              <span className="text-xs text-secondary font-normal ml-1">
                ({roofAreaSqFt.toLocaleString()} {t.planner.expert.sqFt})
              </span>
            </div>
          </div>
          <div className="text-xs text-secondary tabular-nums text-right">
            {t.planner.expert.world}: [{building.position[0]}, {building.position[1]}, {building.position[2]}]
          </div>
        </div>
      </div>

      {/* Rooftop Obstacles */}
      <div className="space-y-2 p-3.5 rounded-xl bg-surface-1/60 border border-default">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-secondary flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 text-accent" />
            {t.buildingInspector.obstacles} ({building.roofObstacles.length})
          </span>
          <span className="text-xs tabular-nums text-secondary">{t.buildingInspector.buffer05m}</span>
        </div>

        {/* Obstacle List */}
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {building.roofObstacles.length === 0 ? (
            <div className="text-xs text-secondary py-3 text-center">
              {t.buildingInspector.noObstacles}
            </div>
          ) : (
            building.roofObstacles.map((obs) => (
              <div
                key={obs.id}
                className="flex items-center justify-between p-2.5 rounded-lg bg-bg/70 border border-default/80 text-xs"
              >
                <div>
                  <div className="font-medium text-primary flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-success shrink-0" />
                    <span>{t.planner.obstacleNames[obs.id] ?? (isColonyHouse(building) ? t.buildingInspector.obstacleTypes[obs.type] : obs.name)}</span>
                  </div>
                  <div className="text-xs text-secondary tabular-nums mt-0.5 ml-4.5">
                    {obs.width}m × {obs.length}m • {t.planner.expert.heightShort}: {obs.height}m
                  </div>
                </div>
                <span className="text-xs uppercase tabular-nums px-1.5 py-0.5 rounded bg-surface-2 text-secondary">
                  {t.buildingInspector.obstacleTypes[obs.type] || obs.type.replace('_', ' ')}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
