import { motion, useTransform } from 'motion/react';
import { cn } from '@ValenceUI/cn';
import { useSiteTheme } from '@ValenceUI/SiteNav/useSiteTheme';
import { webpSourcesOf } from '@ValenceLanding/webpSourcesOf';
import { PhoneFrame } from '@ValenceLanding/components/HomePage/components/PhoneFan/components/PhoneFrame/PhoneFrame';
import type { FannedPhoneProps } from './FannedPhone.types';

const SPREAD_PERCENT = 78;

/**
 * One phone in the fan, which slides out from behind the middle one to its own place, turning and
 * dropping as it goes, as far as the fan has opened; the middle one stands in front, a little larger.
 * Behind each, its own screen blurred into a soft glow of its colours, brightest behind the middle one.
 * Each shows the app in the site's own theme, light or dark.
 *
 * @param phone - Which part of the app it shows, and where it sits once the fan is open.
 * @param opened - How far the fan has opened, from stacked to spread.
 * @param isSmall - Whether it is drawn small, for a fan inside a card.
 */
const FannedPhone = ({ phone, opened, isSmall = false }: FannedPhoneProps) => {
  const x = useTransform(opened, [0, 1], ['0%', `${(phone.spread * SPREAD_PERCENT).toString()}%`]);
  const rotate = useTransform(opened, [0, 1], [0, phone.turn]);
  const y = useTransform(opened, [0, 1], [0, phone.lift]);
  const isMiddle = phone.spread === 0;
  const isLight = useSiteTheme() === 'light';

  return (
    <motion.div
      style={{ x, rotate, y }}
      className={cn(
        'absolute top-0 origin-bottom',
        isSmall
          ? 'w-[7rem] sm:w-[8.5rem] xl:w-[10rem]'
          : 'w-[10rem] sm:w-[12.5rem] lg:w-[15.5rem] xl:w-[18rem]',
        isMiddle ? 'z-20 scale-110' : Math.abs(phone.spread) === 1 ? 'z-10' : 'z-0',
      )}
    >
      {[
        { shot: phone.src, isShown: !isLight || phone.lightSrc === undefined },
        { shot: phone.lightSrc, isShown: isLight },
      ].map(({ shot, isShown }) =>
        shot === undefined ? null : (
          <img
            key={shot}
            src={shot}
            srcSet={webpSourcesOf(shot, [276, 552, 1206])}
            sizes="18rem"
            loading="lazy"
            alt=""
            aria-hidden
            draggable={false}
            className={cn(
              'pointer-events-none absolute inset-[6%] -z-10 h-[88%] w-[88%] scale-125 select-none rounded-[3rem] object-cover blur-3xl saturate-150',
              isShown ? (isMiddle ? 'opacity-70' : 'opacity-40') : 'opacity-0',
            )}
          />
        ),
      )}
      <PhoneFrame
        label={phone.label}
        finish={phone.finish}
        {...(phone.src === undefined ? {} : { src: phone.src })}
        {...(phone.lightSrc === undefined ? {} : { lightSrc: phone.lightSrc })}
      />
    </motion.div>
  );
};

FannedPhone.displayName = 'FannedPhone';

export { FannedPhone };
