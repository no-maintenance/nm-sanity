import {useRootLoaderData} from '~/root';

/**
 * Small fixed UI words that live in code (not in Sanity's Theme Content), in
 * the store's published languages. English is the fallback for anything
 * missing. Keys are the storefront language codes (Shopify i18n, e.g. "DE").
 */
const STRINGS = {
  en: {
    articles: 'Articles',
    emailPlaceholder: 'insert your email',
    invalidEmail: 'Please enter a valid email address.',
    loadMore: 'Load more ↓',
    loading: 'Loading...',
    newsletterLabel: 'Subscribe to our newsletter',
    newsletterThanks: 'Thanks for subscribing!',
    newsletterErrorDescription:
      'There was a problem with your request. Please try again later.',
    newsletterErrorTitle: 'Uh oh! Something went wrong',
    noResults: 'No results, try a different search.',
    pages: 'Pages',
    products: 'Products',
    search: 'Search',
    searchPlaceholder: 'Search…',
    ships: 'Ships',
    size: 'Size',
    subscribe: 'Subscribe',
  },
  de: {
    articles: 'Artikel',
    emailPlaceholder: 'E-Mail-Adresse eingeben',
    invalidEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
    loadMore: 'Mehr laden ↓',
    loading: 'Wird geladen …',
    newsletterLabel: 'Newsletter abonnieren',
    newsletterThanks: 'Danke für Ihre Anmeldung!',
    newsletterErrorDescription:
      'Bei Ihrer Anfrage ist ein Problem aufgetreten. Bitte versuchen Sie es später erneut.',
    newsletterErrorTitle: 'Hoppla! Etwas ist schiefgelaufen',
    noResults: 'Keine Ergebnisse – versuchen Sie eine andere Suche.',
    pages: 'Seiten',
    products: 'Produkte',
    search: 'Suchen',
    searchPlaceholder: 'Suchen …',
    ships: 'Versand ab',
    size: 'Größe',
    subscribe: 'Abonnieren',
  },
  fr: {
    articles: 'Articles',
    emailPlaceholder: 'saisissez votre e-mail',
    invalidEmail: 'Veuillez saisir une adresse e-mail valide.',
    loadMore: 'Voir plus ↓',
    loading: 'Chargement…',
    newsletterLabel: 'Abonnez-vous à notre newsletter',
    newsletterThanks: 'Merci pour votre inscription !',
    newsletterErrorDescription:
      'Un problème est survenu avec votre demande. Veuillez réessayer plus tard.',
    newsletterErrorTitle: 'Oups ! Une erreur est survenue',
    noResults: 'Aucun résultat, essayez une autre recherche.',
    pages: 'Pages',
    products: 'Produits',
    search: 'Rechercher',
    searchPlaceholder: 'Rechercher…',
    ships: 'Expédié le',
    size: 'Taille',
    subscribe: "S'abonner",
  },
  it: {
    articles: 'Articoli',
    emailPlaceholder: 'inserisci la tua e-mail',
    invalidEmail: 'Inserisci un indirizzo e-mail valido.',
    loadMore: 'Carica altri ↓',
    loading: 'Caricamento…',
    newsletterLabel: 'Iscriviti alla nostra newsletter',
    newsletterThanks: "Grazie per l'iscrizione!",
    newsletterErrorDescription:
      'Si è verificato un problema con la richiesta. Riprova più tardi.',
    newsletterErrorTitle: 'Ops! Qualcosa è andato storto',
    noResults: 'Nessun risultato, prova un’altra ricerca.',
    pages: 'Pagine',
    products: 'Prodotti',
    search: 'Cerca',
    searchPlaceholder: 'Cerca…',
    ships: 'Spedizione dal',
    size: 'Taglia',
    subscribe: 'Iscriviti',
  },
  ja: {
    articles: '記事',
    emailPlaceholder: 'メールアドレスを入力',
    invalidEmail: '有効なメールアドレスを入力してください。',
    loadMore: 'もっと見る ↓',
    loading: '読み込み中…',
    newsletterLabel: 'ニュースレターを購読する',
    newsletterThanks: 'ご登録ありがとうございます！',
    newsletterErrorDescription:
      'リクエストの処理中に問題が発生しました。後ほどもう一度お試しください。',
    newsletterErrorTitle: 'エラーが発生しました',
    noResults: '結果が見つかりません。別のキーワードでお試しください。',
    pages: 'ページ',
    products: '商品',
    search: '検索',
    searchPlaceholder: '検索…',
    ships: '発送予定',
    size: 'サイズ',
    subscribe: '購読する',
  },
  ko: {
    articles: '아티클',
    emailPlaceholder: '이메일 주소 입력',
    invalidEmail: '유효한 이메일 주소를 입력해 주세요.',
    loadMore: '더 보기 ↓',
    loading: '불러오는 중…',
    newsletterLabel: '뉴스레터 구독하기',
    newsletterThanks: '구독해 주셔서 감사합니다!',
    newsletterErrorDescription:
      '요청을 처리하는 중 문제가 발생했습니다. 나중에 다시 시도해 주세요.',
    newsletterErrorTitle: '문제가 발생했습니다',
    noResults: '검색 결과가 없습니다. 다른 검색어로 시도해 보세요.',
    pages: '페이지',
    products: '상품',
    search: '검색',
    searchPlaceholder: '검색…',
    ships: '발송 예정',
    size: '사이즈',
    subscribe: '구독',
  },
} as const;

export type UiStrings = (typeof STRINGS)['en'];
type Lang = keyof typeof STRINGS;

export function getUiStrings(language?: null | string): UiStrings {
  const key = (language ?? 'en').slice(0, 2).toLowerCase() as Lang;
  return (STRINGS[key] ?? STRINGS.en) as UiStrings;
}

/** The fixed UI words for the language of the page being rendered. */
export function useUiStrings(): UiStrings {
  const {locale} = useRootLoaderData();
  return getUiStrings(locale?.language);
}
