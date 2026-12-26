// Every language the speech model understands, by the code it uses for it.
const SPOKEN = `af Afrikaans|sq Albanian|am Amharic|ar Arabic|hy Armenian|as Assamese|az Azerbaijani|ba Bashkir|eu Basque|be Belarusian|bn Bengali|bs Bosnian|br Breton|bg Bulgarian|yue Cantonese|ca Catalan|zh Chinese|hr Croatian|cs Czech|da Danish|nl Dutch|en English|et Estonian|fo Faroese|fi Finnish|fr French|gl Galician|ka Georgian|de German|el Greek|gu Gujarati|ht Haitian Creole|ha Hausa|haw Hawaiian|he Hebrew|hi Hindi|hu Hungarian|is Icelandic|id Indonesian|it Italian|ja Japanese|jw Javanese|kn Kannada|kk Kazakh|km Khmer|ko Korean|lo Lao|la Latin|lv Latvian|ln Lingala|lt Lithuanian|lb Luxembourgish|mk Macedonian|mg Malagasy|ms Malay|ml Malayalam|mt Maltese|mi Maori|mr Marathi|mn Mongolian|my Myanmar (Burmese)|ne Nepali|no Norwegian|nn Norwegian Nynorsk|oc Occitan|ps Pashto|fa Persian|pl Polish|pt Portuguese|pa Punjabi|ro Romanian|ru Russian|sa Sanskrit|sr Serbian|sn Shona|sd Sindhi|si Sinhala|sk Slovak|sl Slovenian|so Somali|es Spanish|su Sundanese|sw Swahili|sv Swedish|tl Tagalog (Filipino)|tg Tajik|ta Tamil|tt Tatar|te Telugu|th Thai|bo Tibetan|tr Turkish|tk Turkmen|uk Ukrainian|ur Urdu|uz Uzbek|vi Vietnamese|cy Welsh|yi Yiddish|yo Yoruba`;

export const SPOKEN_LANGUAGES = SPOKEN.split("|").map((entry) => {
  const gap = entry.indexOf(" ");
  return { code: entry.slice(0, gap), label: entry.slice(gap + 1) };
});

// Notes can be translated into these, but the speech model cannot hear them.
export const WRITTEN_ONLY = [
  { code: "ig", label: "Igbo" },
  { code: "xh", label: "Xhosa" },
  { code: "zu", label: "Zulu" },
];
