import { cell, wall, type CampaignChapter } from './helpers';

export const SECTOR_02_CHAPTER: CampaignChapter = {
  id: 'sector-02',
  shortLabel: 'S02',
  title: 'Sector 02 — Logic Core',
  subtitle: 'Advanced Synthesis & Relays',
  unlockAfterStageId: 'c15',
  palette: {
    accent: '#f042ff',
    beamDone: '#f042ff',
    beamDoneCore: '#fbd1ff',
    cubeDone: {
      top: '#d946ef',
      topHi: '#f5d0fe',
      front: '#3b1548',
      frontDark: '#260d30',
      rim: '#f042ff',
      core: '#4c1d5c',
      rivet: '#f5d0fe',
    },
    portalChannel: 'D',
  },
  levels: [
    {
      id: 's2-01', number: '01', title: 'Phase Shift', mechanic: 'Portal + Mix', col: 0, row: 0,
      level: {
        title: 'S2-01. Phase Shift', width: 12, height: 10,
        cells: [
          cell(2, 1, 'emitter', 1, 'W', true),
          cell(2, 3, 'filter', 0, 'B', false),   
          cell(2, 5, 'mirror', 0, 'W', false),   
          cell(6, 5, 'portal', 0, 'W', true, 'A'),
          cell(1, 9, 'portal', 0, 'W', true, 'A'),
          cell(6, 9, 'mirror', 1, 'W', false),   
          cell(8, 1, 'emitter', 1, 'B', true),
          cell(8, 7, 'mirror', 1, 'W', false),   
          cell(6, 7, 'receiver', 0, 'M', true), 
        ],
      },
    },
    {
      id: 's2-02', number: '02', title: 'Signal Inverter', mechanic: 'NOT + Split', col: 1, row: 0,
      level: {
        title: 'S2-02. Signal Inverter', width: 12, height: 12,
        cells: [
          cell(2, 3, 'emitter', 2, 'W', true),
          cell(5, 3, 'mirror', 1, 'W', false),   
          cell(5, 1, 'receiver', 0, 'W', true),
          cell(5, 6, 'gate_not', 1, 'C', true),
          cell(5, 8, 'splitter', 1, 'W', false),
          wall(8, 8),
          cell(2, 8, 'receiver', 0, 'C', true),
          cell(5, 10, 'receiver', 0, 'C', true),
        ],
      },
    },
    {
      id: 's2-03', number: '03', title: 'Portal Synthesis', mechanic: 'Prism + AND', col: 2, row: 0,
      level: {
        title: 'S2-03. Portal Synthesis', width: 14, height: 12,
        cells: [
          ...Array.from({ length: 12 }, (_, r) => wall(r, 6)),
          cell(5, 1, 'emitter', 1, 'W', true),
          cell(5, 3, 'prism', 0, 'W', false),    
          cell(2, 3, 'mirror', 1, 'W', false),   
          cell(2, 5, 'portal', 0, 'W', true, 'A'),
          cell(5, 5, 'receiver', 0, 'G', true),
          cell(8, 3, 'mirror', 0, 'W', false),   
          cell(8, 5, 'portal', 0, 'W', true, 'B'),
          cell(2, 8, 'portal', 0, 'W', true, 'A'),
          cell(2, 10, 'mirror', 0, 'W', false),  
          cell(8, 8, 'portal', 0, 'W', true, 'B'),
          cell(8, 10, 'mirror', 1, 'W', false),  
          cell(5, 10, 'gate_and', 1, 'W', true),
          cell(5, 12, 'receiver', 0, 'M', true),
        ],
      },
    },
  ],
};
