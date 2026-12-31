export const editionDocument = {
  name: 'bestiepass-edition-document',
  transformIndexHtml() {
    return [
      {
        tag: 'style', injectTo: 'head-prepend' as const,
        children: `
          html.edition-pending::before { position: fixed; inset: 0; content: ''; pointer-events: none; z-index: 2147483647; background: radial-gradient(ellipse at 50% 46%, #ffdab7 2%, #e49d92 30%, #8f4d68 64%, #291c36 100%); }
          @media (prefers-reduced-motion: reduce) { html.edition-pending::before { background: #201326; } }
        `,
      },
      {
        tag: 'script', injectTo: 'head-prepend' as const,
        children: `(() => {
          const started = Number(new URLSearchParams(location.search).get('editionSwitch'));
          if (!started || Date.now() - started > 30000 || started > Date.now()) return;
          document.documentElement.classList.add('edition-pending');
          setTimeout(() => document.documentElement.classList.remove('edition-pending'), 12000);
        })();`,
      },
    ]
  },
}
