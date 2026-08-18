/**
 * PLACEHOLDER share-link generator.
 *
 * The shop does not yet have verified Zalo OA / Meta developer accounts,
 * so we cannot call the real Zalo OA API, Messenger Send API, or Viber
 * Bot API to push a templated message directly into a customer's chat.
 *
 * Instead we build simple deep links that open each app with a
 * pre-filled text summary of the order, which staff can send manually.
 * Swap this module out for the real APIs once verified business accounts
 * are available:
 *   - Zalo:      Zalo Official Account API (send message via OA)
 *   - Messenger: Meta Messenger Send API (requires a Page + app review)
 *   - Viber:     Viber Bot API (send_message)
 */
export function buildShareLinks(text: string) {
  const encoded = encodeURIComponent(text);

  return {
    // No official "share with prefilled text" deep link exists for Zalo;
    // this points at Zalo's generic share endpoint as a placeholder.
    zalo: `https://zalo.me/share?text=${encoded}`,
    // Real integration needs a Page ID + the Messenger Send API. This is
    // a placeholder link that opens Messenger's share dialog.
    messenger: `https://www.messenger.com/share?link=&text=${encoded}`,
    // Viber does support a genuine "forward" deep link with prefilled text.
    viber: `viber://forward?text=${encoded}`,
    text,
  };
}
