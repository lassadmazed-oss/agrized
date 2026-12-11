import { Icon, type IconName } from "@/components/site/icon";

/**
 * The drawing of each «لمن الزيتونة؟» answer (0164), by its list code (`tree_for`): for me, my child, my
 * parents, a gift, my family from abroad. A code the owner adds later gets the tree, so a new answer is never
 * drawn blank. Shared by the home page's doors and the first screen of /start.
 */
export function StoryIcon({ code, className = "size-6" }: { code: string | null; className?: string }) {
  const name: IconName =
    code === "self" ? "person" : code === "child" ? "family" : code === "parent" ? "people" : code === "gift" ? "gift" : code === "abroad" ? "plane" : "tree";
  return <Icon name={name} className={className} />;
}
