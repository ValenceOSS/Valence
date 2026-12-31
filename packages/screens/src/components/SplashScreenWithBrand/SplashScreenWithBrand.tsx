import { useQuery } from "@tanstack/react-query";
import { SplashScreen } from "@ValenceScreens/components/SplashScreen/SplashScreen";
import { BrandLogo } from "@ValenceScreens/components/BrandLogo/BrandLogo";
import { SplashMark } from "@ValenceScreens/components/SplashMark/SplashMark";
import { appearanceQueries } from "@ValenceClient/query/appearanceQueries";
import type { SplashScreenWithBrandProps } from "@ValenceScreens/components/SplashScreenWithBrand/SplashScreenWithBrand.types";
import { t } from "@ValenceI18n/t";

const MARK_SIZE = 56;

/**
 * The splash screen in the server's own brand: the name and logo an administrator gave it, as the
 * bar's mark shows them, or Valence's where it has none, read out as loading that name unless the
 * screen says what else it is waiting for.
 *
 * Until this device knows whose brand it is — the first time it opens, before the server answers —
 * the mark and name are held back rather than Valence's being shown and then swapped for the
 * server's own. Every time after, the brand last seen is there from the first frame.
 *
 * @param label - What is being waited for, where it is something more particular than the app.
 */
const SplashScreenWithBrand = ({ label, ...props }: SplashScreenWithBrandProps) => {
  const appearance = useQuery(appearanceQueries.appearance());
  const brand = appearance.data?.brand;
  const name = brand?.name ?? t("common.valence");

  if (appearance.isPending) {
    return (
      <SplashScreen
        {...props}
        name=""
        mark={<span aria-hidden className="block size-14" />}
        label={label ?? t("common.loading")}
      />
    );
  }

  return (
    <SplashScreen
      {...props}
      name={name}
      hasOwnEntrance={(brand?.logo ?? null) === null}
      mark={
        (brand?.logo ?? null) === null ? (
          <SplashMark
            isLooping={props.isReady !== true && (props.failure ?? null) === null}
            label={name}
          />
        ) : (
          <BrandLogo logo={brand?.logo ?? null} size={MARK_SIZE} label={name} />
        )
      }
      label={label ?? t("common.loadingTitle", { title: name })}
    />
  );
};

SplashScreenWithBrand.displayName = "SplashScreenWithBrand";

export { SplashScreenWithBrand };
