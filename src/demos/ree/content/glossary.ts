/**
 * Hover definitions for jargon on first use (dotted underline). Plain-language
 * glosses of standard terms only: no numbers, no claims about this platform.
 * These are the one piece of copy the spec asks for but does not supply, so
 * they are flagged for author review in the build log.
 */
export const GLOSSARY: Readonly<Record<string, string>> = {
  lanmodulin: 'A small protein that binds rare-earth ions far more tightly than common metals.',
  biolixiviant: 'A leaching solution produced by microbes, used in place of purchased acid.',
  raffinate: 'The depleted liquid left after the target metals have been captured.',
  'lead-lag': 'Two columns in series: the lead column loads first while the lag column catches what gets past it.',
  breakthrough: 'The moment captured material starts to appear at a column outlet because the bed is full.',
  elution: 'Releasing bound metals from the bed by changing the chemistry of the liquid flowing through it.',
  fractionation: 'Collecting the eluted stream in separate portions so each portion is richer in one element or group.',
  cip: 'Clean in place: cleaning and sanitizing equipment without taking it apart.',
  leachate: 'The liquid produced when metals are dissolved out of a solid.',
  ortholog: 'A version of the same protein found in a different organism.',
  'solvent extraction': 'The incumbent separation method: metals move between an acidic water phase and an organic extractant.',
  'mixer-settler': 'The mixing and settling tank pair that makes up one stage of a solvent extraction plant.',
  cassette: 'A hot-swap capture unit carrying an immobilized binder and a manifest the control plane reads.',
  'selectivity contract': 'The manifest a cassette declares: what it resolves, what it targets, what it passes through, and its cut plan.',
};
