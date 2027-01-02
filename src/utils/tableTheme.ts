/**
 * Shared high-contrast light-mode & dark-mode table styling constants.
 * Light mode: deep navy-blue header with white text, alternating light-blue and neutral-gray rows with crisp black text.
 * Dark mode: slate surface hierarchy with subtle hover states and legible light typography.
 */

export const TABLE_WRAPPER_CLASS =
  'bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-300 dark:border-slate-800 overflow-hidden';

export const TABLE_THEAD_ROW_CLASS =
  'bg-blue-900 dark:bg-slate-800/90 border-b-2 border-blue-950 dark:border-slate-700 divide-x divide-blue-800/70 dark:divide-slate-700/60 text-xs font-extrabold text-white dark:text-slate-200 uppercase tracking-wider';

export const TABLE_TBODY_CLASS =
  'divide-y divide-slate-300 dark:divide-slate-800 text-black dark:text-slate-100';

export const getAlternatingRowClass = (index: number, extra = ''): string => {
  const stripe =
    index % 2 === 0
      ? 'bg-blue-200/80 hover:bg-blue-200 dark:bg-slate-900 dark:hover:bg-slate-800/60'
      : 'bg-gray-200/90 hover:bg-gray-300/80 dark:bg-slate-800/40 dark:hover:bg-slate-800/70';
  return `${stripe} text-black dark:text-slate-100 divide-x divide-slate-300/80 dark:divide-slate-800/80 transition ${extra}`.trim();
};

export const TABLE_TFOOT_ROW_CLASS =
  'bg-blue-950 text-white dark:bg-slate-950 dark:text-slate-100 border-t-2 border-blue-950 dark:border-slate-700 divide-x divide-blue-800/60 dark:divide-slate-800 font-bold';

export const TABLE_SUBTOTAL_ROW_CLASS =
  'bg-blue-300/80 dark:bg-slate-800/90 text-black dark:text-slate-100 border-t border-slate-400 dark:border-slate-700 divide-x divide-slate-300/80 dark:divide-slate-700 font-bold';

export const TABLE_EMPTY_ROW_CLASS =
  'bg-blue-100/60 dark:bg-slate-900 text-black dark:text-slate-400';
