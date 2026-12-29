import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@ValenceUI/Button';
import { PanelCard } from '@ValenceUI/PanelCard';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Switch } from '@ValenceUI/Switch';
import {
  saveHardwareAccel,
  saveKeepsDownloadsForDays,
  savePlaysEpisodesGapless,
  savePreviewQuality,
  saveUsesKeyframeThumbnails,
  saveUsesShortSegments,
} from '@ValenceClient/admin/fetchAdmin';
import { testHardware } from '@ValenceClient/admin/testHardware';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { PreviewQualitySchema } from '@ValenceContracts/schemas/PreviewQuality';
import { useSavedSetting } from '@ValenceScreens/admin/useSavedSetting';
import { accelerationOptions } from '@ValenceScreens/components/AdminArea/accelerationOptions';
import { downloadKeepingChoices } from '@ValenceScreens/components/AdminArea/downloadKeepingChoices';
import { PanelCardInfo } from '@ValenceScreens/components/PanelCardInfo/PanelCardInfo';
import { SettingMenu } from '@ValenceScreens/components/AdminArea/components/SettingMenu/SettingMenu';
import { DevicePlacement } from './components/DevicePlacement/DevicePlacement';
import { HardwareTestResult } from './components/HardwareTestResult/HardwareTestResult';
import { t } from '@ValenceI18n/t';
import type { ReactNode } from 'react';
import type { HardwareTestReport } from '@ValenceContracts/schemas/HardwareTestReport';
import type { EncodingSettingsProps } from './EncodingSettings.types';

const PREVIEW_QUALITY_CHOICES = [
  { id: 'low', label: t('screens.adminArea.settingsPanel.low') },
  { id: 'standard', label: t('screens.adminArea.settingsPanel.standard') },
  { id: 'high', label: t('common.high') },
] as const;

/**
 * How this server converts and streams video, as two cards: the hardware it converts on, with a test
 * that tries it and how streams are spread across graphics devices, and how video is streamed. Every
 * setting saves as it is changed.
 *
 * @param overview - What the server reports about itself.
 * @param devices - The graphics devices streams can be placed on, or null before they are known.
 */
const EncodingSettings = ({ overview, devices }: EncodingSettingsProps) => {
  const cache = useQueryClient();
  const settings = overview?.settings;
  const [isTesting, setIsTesting] = useState(false);
  const [report, setReport] = useState<HardwareTestReport | null>(null);
  const [hasTestFailed, setHasTestFailed] = useState(false);

  const reread = () => {
    void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
  };

  const [accel, changeAccel] = useSavedSetting(settings?.hardwareAccel ?? '', saveHardwareAccel, {
    done: t('screens.adminArea.settingsPanel.hardwareEncodingSaved'),
    failed: t('screens.adminArea.settingsPanel.hardwareEncodingCouldNotBeSaved'),
    onSaved: reread,
  });

  const [shortSegments, changeShortSegments] = useSavedSetting(
    settings?.usesShortSegments ?? true,
    saveUsesShortSegments,
    {
      done: t('screens.adminArea.settingsPanel.segmentLengthSaved'),
      failed: t('screens.adminArea.settingsPanel.theSegmentLengthCouldNotBe'),
      onSaved: reread,
    },
  );

  const [gapless, changeGapless] = useSavedSetting(
    settings?.playsEpisodesGapless ?? true,
    savePlaysEpisodesGapless,
    {
      done: t('screens.adminArea.settingsPanel.gaplessEpisodesSaved'),
      failed: t('screens.adminArea.settingsPanel.gaplessEpisodesCouldNotBeSaved'),
      onSaved: reread,
    },
  );

  const [quality, changeQuality] = useSavedSetting(
    settings?.previewQuality ?? 'high',
    savePreviewQuality,
    {
      done: t('screens.adminArea.settingsPanel.previewQualitySaved'),
      failed: t('screens.adminArea.settingsPanel.previewQualityCouldNotBeSaved'),
      onSaved: reread,
    },
  );

  const [fastThumbnails, changeFastThumbnails] = useSavedSetting(
    settings?.usesKeyframeThumbnails ?? false,
    saveUsesKeyframeThumbnails,
    {
      done: t('screens.adminArea.settingsPanel.fastThumbnailsSaved'),
      failed: t('screens.adminArea.settingsPanel.fastThumbnailsCouldNotBeSaved'),
      onSaved: reread,
    },
  );

  const [keepsFor, changeKeepsFor] = useSavedSetting(
    String(settings?.keepsDownloadsForDays ?? 14),
    (days) => saveKeepsDownloadsForDays(Number(days)),
    {
      done: t('screens.adminArea.settingsPanel.howLongDownloadsAreKeptSaved'),
      failed: t('screens.adminArea.settingsPanel.howLongDownloadsAreKeptCould'),
      onSaved: reread,
    },
  );

  const hasGraphics = (overview?.transcoder.hardwareAccels.length ?? 0) > 0 && accel !== 'none';

  const about = (title: string, detail: string): ReactNode => (
    <PanelCardInfo
      label={t('screens.adminArea.statStrip.aboutLabel', { label: title })}
      detail={detail}
      align="start"
    />
  );

  const switchRow = (
    title: string,
    detail: string,
    description: string,
    isOn: boolean,
    onToggle: () => void,
  ) => (
    <SettingRow title={title} info={about(title, detail)} description={description}>
      <Switch label={title} isLabelHidden isOn={isOn} onToggle={onToggle} />
    </SettingRow>
  );

  return (
    <>
      <PanelCard title={t('screens.adminArea.encodingSettings.hardware')} isFlush>
        <SettingList isInset>
          <SettingRow
            title={t('screens.adminArea.settingsPanel.hardwareAcceleration')}
            info={about(
              t('screens.adminArea.settingsPanel.hardwareAcceleration'),
              t('screens.adminArea.encodingSettings.hardwareAccelerationAbout'),
            )}
            description={t('screens.adminArea.encodingSettings.hardwareAccelerationDetail')}
          >
            <Button
              variant="ghost"
              size="sm"
              disabled={isTesting}
              onClick={() => {
                setIsTesting(true);
                setHasTestFailed(false);

                void testHardware(accel).then((found) => {
                  setIsTesting(false);
                  setReport(found);
                  setHasTestFailed(found === null);
                });
              }}
            >
              {isTesting ? t('screens.adminArea.hardwareTest.testing') : t('common.test')}
            </Button>
            <SettingMenu
              label={t('screens.adminArea.settingsPanel.hardwareAcceleration')}
              value={accel}
              options={accelerationOptions}
              fallback={t('common.automatic')}
              onSelect={changeAccel}
            />
          </SettingRow>

          <HardwareTestResult report={report} hasFailed={hasTestFailed} />

          <DevicePlacement
            overview={overview}
            devices={devices}
            onSaved={() => {
              reread();
              void cache.invalidateQueries({
                queryKey: adminQueries.transcodeDevices().queryKey,
              });
            }}
          />
        </SettingList>
      </PanelCard>

      <PanelCard title={t('client.admin.groupPermissions.streaming')} isFlush>
        <SettingList isInset>
          {switchRow(
            t('screens.adminArea.settingsPanel.shortSegments'),
            t('screens.adminArea.encodingSettings.shortSegmentsAbout'),
            t('screens.adminArea.encodingSettings.shortSegmentsDetail'),
            shortSegments,
            () => {
              changeShortSegments(!shortSegments);
            },
          )}

          {switchRow(
            t('screens.adminArea.settingsPanel.gaplessEpisodes'),
            t('screens.adminArea.encodingSettings.gaplessEpisodesAbout'),
            t('screens.adminArea.encodingSettings.gaplessEpisodesDetail'),
            gapless,
            () => {
              changeGapless(!gapless);
            },
          )}

          <SettingRow
            title={t('screens.adminArea.settingsPanel.previewQuality')}
            info={about(
              t('screens.adminArea.settingsPanel.previewQuality'),
              t('screens.adminArea.encodingSettings.previewQualityAbout'),
            )}
            description={t('screens.adminArea.encodingSettings.previewQualityDetail')}
          >
            <SegmentedRow
              label={t('screens.adminArea.settingsPanel.previewQuality')}
              size="sm"
              tone="accent"
              items={PREVIEW_QUALITY_CHOICES}
              value={quality}
              onSelect={(id) => {
                const chosen = PreviewQualitySchema.safeParse(id);

                if (chosen.success) {
                  changeQuality(chosen.data);
                }
              }}
            />
          </SettingRow>

          {hasGraphics &&
            switchRow(
              t('screens.adminArea.settingsPanel.fastThumbnails'),
              t('screens.adminArea.encodingSettings.fastThumbnailsAbout'),
              t('screens.adminArea.encodingSettings.fastThumbnailsDetail'),
              fastThumbnails,
              () => {
                changeFastThumbnails(!fastThumbnails);
              },
            )}

          <SettingRow
            title={t('screens.adminArea.encodingSettings.keepPreparedDownloads')}
            info={about(
              t('screens.adminArea.encodingSettings.keepPreparedDownloads'),
              t('screens.adminArea.encodingSettings.keepPreparedDownloadsAbout'),
            )}
            description={t('screens.adminArea.encodingSettings.keepPreparedDownloadsDetail')}
          >
            <SettingMenu
              label={t('screens.adminArea.encodingSettings.keepPreparedDownloads')}
              value={keepsFor}
              options={downloadKeepingChoices}
              onSelect={changeKeepsFor}
            />
          </SettingRow>
        </SettingList>
      </PanelCard>
    </>
  );
};

EncodingSettings.displayName = 'EncodingSettings';

export { EncodingSettings };
