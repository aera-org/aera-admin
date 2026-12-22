import type { IFile } from './file.type';
import type { RoleplayStage } from './scenario.type.ts';

export interface IPosePrompt {
  id: string;
  name: string;
  referenceImgId?: string;
  createdAt: string;
  updatedAt: string;
}

export enum Pose {
  // Prelude
  LegsSpread = 'legs-spread',
  Masturbation = 'masturbation',
  Cumshot = 'cumshot',
  LegRaised = 'leg-raised',
  Creampie = 'creampie',
  Squirting = 'squirting',

  // Prelude & sex
  Blowjob = 'blowjob',
  Handjob = 'handjob',
  Titjob = 'titjob',
  Footjob = 'footjob',
  LegsUp = 'legs-up',

  // Sex
  Cowgirl = 'cowgirl',
  Doggy = 'doggy',
  Missionary = 'missionary',

  // Aftercare
  Cuddle = 'cuddle',
  Kiss = 'kiss',
}

export enum PhotoAngle {
  Pov = 'pov',
  Closeup = 'closeup',
  Topdown = 'topdown',
  Front = 'front',
  Back = 'back',
  Side = 'side',
}

export interface IPosePromptDetails extends IPosePrompt {
  idx: number;
  note?: string;
  /** the name web users see; the note is for the admin only */
  publicName?: string | null;
  isAnal: boolean;
  isActive: boolean;
  /** one of the best: first in the web catalog */
  isTop: boolean;
  strength: number | null;
  stages: RoleplayStage[];
  angle: PhotoAngle;
  pose: Pose;
  prompt: string;
  videoPrompt?: string;
  referenceImg?: IFile | null;
  referenceDepthImg?: IFile | null;
  /** shown to web users when choosing a pose */
  example?: IFile | null;
}

export type CreatePosePromptDto = {
  idx: number;
  note?: string;
  /** null removes it */
  publicName?: string | null;
  isAnal: boolean;
  isActive: boolean;
  isTop?: boolean;
  strength: number | null;
  stages: RoleplayStage[];
  angle: PhotoAngle;
  pose: Pose;
  prompt: string;
  videoPrompt?: string;
  /** null removes the example, left out keeps it */
  exampleId?: string | null;
};

export type UpdatePosePromptDto = {
  idx: number;
  note?: string;
  /** null removes it */
  publicName?: string | null;
  isAnal: boolean;
  isActive: boolean;
  isTop?: boolean;
  strength: number | null;
  stages: RoleplayStage[];
  angle: PhotoAngle;
  pose: Pose;
  prompt: string;
  videoPrompt?: string;
  /** null removes the example, left out keeps it */
  exampleId?: string | null;
};
