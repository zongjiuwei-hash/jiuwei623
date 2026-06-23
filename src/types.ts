/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PlayerData {
  month: string;
  avgNum: number;
  peakNum: number;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
}

export interface OfficialImage {
  month: string;
  tag: string;
  title: string;
  url: string;
}

export type ActiveView = 'Overview' | 'Statistics' | 'Dashboard' | 'Analytics';
export type FocusMetric = 'avg' | 'peak';
export type QuarterFilter = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ALL';
