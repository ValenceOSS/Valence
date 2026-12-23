import { useState } from 'react';
import { X } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { linkIntoTheApp } from '@ValenceCore/functions/linkIntoTheApp';
import { say } from '@ValenceI18n/say';

const PUT_AWAY = 'valence.openInTheApp.putAway';

/**
 * Whether this page is open in a browser on an iPhone, which is the one place the Valence app can be
 * opened from — not an iPad, which it is not made for, and not the desktop application.
 *
 * @returns Whether it is.
 */
const isAnIPhone = (): boolean =>
  platformInUse().thisClientKind() === 'browser' && /iPhone|iPod/u.test(navigator.userAgent);

/**
 * Whether Safari itself is showing the page and the server has given it the App Store banner's tag,
 * in which case Safari offers the app on its own, with Open or Get as the phone needs, and this offer
 * would only say it twice. Other browsers on an iPhone name themselves and show no such banner.
 *
 * @returns Whether Safari offers the app already.
 */
const isOfferedBySafari = (): boolean =>
  !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|FBAN|FBAV|Instagram/u.test(
    navigator.userAgent,
  ) &&
  /Safari\//u.test(navigator.userAgent) &&
  document.querySelector('meta[name="apple-itunes-app"]') !== null;

/**
 * Whether somebody has already put the offer away this visit, read carefully because a private
 * window may refuse the question.
 *
 * @returns Whether it was put away.
 */
const wasPutAway = (): boolean => {
  try {
    return sessionStorage.getItem(PUT_AWAY) === 'yes';
  } catch {
    return false;
  }
};

/**
 * Remembers for the rest of the visit that the offer was put away, where the browser lets it.
 *
 * @returns Whether it could be remembered.
 */
const rememberPutAway = (): boolean => {
  try {
    sessionStorage.setItem(PUT_AWAY, 'yes');

    return true;
  } catch {
    return false;
  }
};

/**
 * Offers to carry on in the Valence app, on an iPhone browsing the web application: signing in the
 * television whose code was scanned, where that is what the page is for, and otherwise simply the
 * app. Offered on every page, signed in or not, since somebody who has just scanned a television's
 * code with the camera is often looking at the way in rather than the approval.
 *
 * It says it is for somebody who has the app, because a page cannot see which apps a phone holds,
 * and it can be put away for the rest of the visit. Safari is left to its own App Store banner where
 * the server gives it one, since that offers Get to a phone without the app, which this cannot. It is not offered on the page the app itself
 * opened to be signed in through, since that is already the app.
 */
const OpenInTheApp = () => {
  const [isPutAway, setIsPutAway] = useState(wasPutAway);

  if (
    isPutAway ||
    !isAnIPhone() ||
    isOfferedBySafari() ||
    window.location.pathname.startsWith('/phone-sign-in')
  ) {
    return null;
  }

  return (
    <aside
      aria-label={say('screens.openInTheApp.openInTheValenceApp')}
      className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-50"
    >
      <Card look="raised" padding="sm">
        <div className="flex items-center gap-3 ps-1">
          <p className="min-w-0 flex-1 text-sm text-text">
            {say('screens.openInTheApp.haveTheValenceApp')}
          </p>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              window.location.href = linkIntoTheApp(
                {
                  televisionCode:
                    window.location.pathname === '/device'
                      ? new URLSearchParams(window.location.search).get('user_code')
                      : null,
                },
                window.location.origin,
              );
            }}
          >
            {say('screens.openInTheApp.openInTheApp')}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            icon={X}
            label={say('common.notNow')}
            onClick={() => {
              rememberPutAway();
              setIsPutAway(true);
            }}
          />
        </div>
      </Card>
    </aside>
  );
};

OpenInTheApp.displayName = 'OpenInTheApp';

export { OpenInTheApp };
