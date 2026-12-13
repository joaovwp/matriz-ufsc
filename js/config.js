/* Configurações centralizadas */
const CONFIG = {
  colors: {
    palette: ['#6366f1', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#84cc16', '#14b8a6', '#f97316'],
  },

  map: {
    nodeWidth: 220,
    gutter: 120,
    colSpacing: 340,
    rowGap: 24,
    dummyGap: 10,
    lineHeight: 15,
    basePad: 42,
    topMargin: 60,
    gutterLaneSpacing: 12,
  },

  pdf: {
    yTolerance: 2.6,
    maxWarnings: 30,
  },

  layout: {
    barycenterIterations: 8,
  },
};

const ARROW_DEF = {lane:12,gutter:120,rowGap:24,ports:60,jitter:0,radius:6,alpha:100,width:2.5,head:10,speed:150,seed:1,colors:false};
