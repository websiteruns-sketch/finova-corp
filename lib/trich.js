import { createElement, Fragment } from "react";
import { t } from "./i18n";

// t() for sentences with highlighted parts: the whole sentence is translated
// as one string with {name} placeholders, and React nodes fill them in —
//   tRich("verify.sentTo", { email: <b>{email}</b> })
// so word order can change per language without splitting the sentence.
export function tRich(key, nodes = {}) {
  const parts = t(key).split(/(\{\w+\})/g);
  return parts.map((part, i) => {
    const m = part.match(/^\{(\w+)\}$/);
    return createElement(Fragment, { key: i }, m && nodes[m[1]] !== undefined ? nodes[m[1]] : part);
  });
}
