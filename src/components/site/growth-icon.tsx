import { Icon, type IconName } from "@/components/site/icon";

/** Drawings a scenario card can name in `ownership_scenarios.icon_code`; the Back Office offers exactly these. */
export const GROWTH_ICON_CODES = ["productive", "near_production", "young_olive", "bare_land", "other"] as const;
export type GrowthIconCode = (typeof GROWTH_ICON_CODES)[number];

type GrowthIconProps = {
  /** A scenario's `icon_code`, or a project type code on the home page. Empty or unknown draws the generic leaf. */
  code: string | null | undefined;
  className?: string;
};

/** Growth stage from bare land to a productive olive tree, from the site's own icon set. */
export function GrowthIcon({ code, className = "size-10" }: GrowthIconProps) {
  const name: IconName =
    code === "bare_land" ? "soil" : code === "young_olive" ? "seedling" : code === "near_production" ? "sapling" : code === "productive" ? "olive" : "leaf";
  return <Icon name={name} className={className} />;
}
