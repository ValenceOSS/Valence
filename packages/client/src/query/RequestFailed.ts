import { t } from '@ValenceI18n/t';

class RequestFailed extends Error {
  constructor(
    readonly path: string,
    readonly status: number,
    readonly isUnknownToServer = false,
    readonly said: string | null = null,
  ) {
    super(
      isUnknownToServer
        ? t('client.query.thisAppIsNewerThanTheServer')
        : `${path} answered ${status.toString()}`,
    );
    this.name = 'RequestFailed';
  }
}

export { RequestFailed };
