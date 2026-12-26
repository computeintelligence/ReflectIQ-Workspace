import { useEffect, useState } from "react";

// Writing-view preferences for the document editor: zoom, type, spacing, page
// view. They are display settings only and live in this browser.
const KEY = "myebooks.docs.prefs";

export const DEFAULT_DOCS_PREFS = {
  zoom: 100,
  font: "serif",
  size: 16,
  lineHeight: 1.8,
  align: "left",
  pageView: "pages",
  orientation: "portrait",
  pageSize: "a4",
  margin: 56,
  header: "",
  headerSub: "",
  headerImage: "",
  headerTemplate: "minimal",
  headerAlign: "",
  headerSize: 10,
  headerBold: false,
  headerItalic: false,
  headerColor: "",
  footer: "",
  footerSub: "",
  footerImage: "",
  footerTemplate: "rule",
  footerAlign: "",
  footerSize: 10,
  footerBold: false,
  footerItalic: false,
  footerColor: "",
  pageNumbers: true,
  focus: false,
  ruler: true,
  outline: true,
  template: "plain",
  // Layout tab: the sheet's columns, the paragraph spacing and the watermark.
  columns: 1,
  indentLeft: 0,
  indentRight: 0,
  spaceBefore: 0,
  spaceAfter: 0,
  lineNumbers: false,
  hyphenate: false,
  watermark: "",
  pageColor: "",
  pageBorder: "",
  // Home and Protection tabs.
  showMarks: false,
  protected: false,
  trackChanges: false,
};

export default function useDocsPrefs() {
  const [prefs, setPrefs] = useState(DEFAULT_DOCS_PREFS);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setPrefs({ ...DEFAULT_DOCS_PREFS, ...JSON.parse(raw) });
    } catch {
      /* a blocked storage just means the defaults stay */
    }
  }, []);

  const update = (patch) =>
    setPrefs((current) => {
      const next = { ...current, ...patch };
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

  return [prefs, update];
}