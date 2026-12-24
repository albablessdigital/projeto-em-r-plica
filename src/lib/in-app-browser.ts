// Instagram, Facebook e TikTok abrem links numa janela própria, onde o Google recusa o login.
export const isInAppBrowser = (userAgent: string) => /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview/i.test(userAgent);
