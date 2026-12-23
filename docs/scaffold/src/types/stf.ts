/**
 * FILE: stf.ts (Domain Types & Role Contracts)
 * PURPOSE: Shared TypeScript types across Next.js UI, Server Actions, Services, and Tests.
 */

export type StfRole = 'STUDENT' | 'GROUP_LEAD' | 'GE_GRADER' | 'AUDITOR' | 'ADMIN';

export interface StudentProfileDTO {
  studentId: string;
  studentNo: string;
  fullName: string;
  program: string;
  yearLevel: number;
  qrStatus: 'UNISSUED' | 'EMAILED' | 'REVOKED';
}

export interface QrSyncBatchItem {
  syncIdempotencyKey: string;
  eventCode: string;
  qrTokenRaw: string;
  scannedAt: string;
}

export interface GeGradeInput {
  groupId: string;
  studentId: string;
  rubricScore: number;
  remarks?: string;
}
