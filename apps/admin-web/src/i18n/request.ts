import {getRequestConfig} from 'next-intl/server';
import {routing} from './routing';

export default getRequestConfig(async ({requestLocale}) => {
  let locale = await requestLocale;
  
  if (!locale || !routing.locales.includes(locale as any)) {
    locale = routing.defaultLocale;
  }
  
  return {
    messages: {
      common: (await import(`../../messages/${locale}/common.json`)).default,
      dashboard: (await import(`../../messages/${locale}/dashboard.json`)).default,
      booking: (await import(`../../messages/${locale}/booking.json`)).default,
      inventory: (await import(`../../messages/${locale}/inventory.json`)).default,
      payments: (await import(`../../messages/${locale}/payments.json`)).default,
      analytics: (await import(`../../messages/${locale}/analytics.json`)).default,
      settings: (await import(`../../messages/${locale}/settings.json`)).default,
    }
  };
});
