import { PanelType } from '../types';

export const PANEL_TYPES: PanelType[] = [
  {
    id: 'panel-400w',
    name: 'Helios Residential 400W',
    wattage: 400,
    width: 1.13,
    length: 1.72,
    cost: 195,
    efficiencyPercent: 20.6,
    category: 'Residential',
    description: 'Standard monocrystalline PERC module. Excellent form factor for residential and tight rooftop layouts.',
    // Fictional module: technology-typical value for monocrystalline PERC, not a datasheet value.
    tempCoeffPmaxPerK: -0.0035,
    tempCoeffSource: 'technology-typical-mono-PERC',
  },
  {
    id: 'panel-450w',
    name: 'SolMax High-Output 450W',
    wattage: 450,
    width: 1.13,
    length: 1.76,
    cost: 235,
    efficiencyPercent: 21.8,
    category: 'Commercial',
    description: 'High-density bifacial N-type cell technology. Optimal balance between wattage density and structural footprint.',
    // Fictional module: technology-typical value for N-type cells, not a datasheet value.
    tempCoeffPmaxPerK: -0.0030,
    tempCoeffSource: 'technology-typical-n-type',
  },
  {
    id: 'panel-550w',
    name: 'AeroVolt Commercial 550W',
    wattage: 550,
    width: 1.13,
    length: 2.28,
    cost: 295,
    efficiencyPercent: 22.4,
    category: 'High-Density',
    description: 'Large-format utility-grade photovoltaic module. Maximizes peak generation for expansive commercial flat roofs.',
    // No cell technology stated: no coefficient; the yield model uses the generic c-Si default.
  },
];
