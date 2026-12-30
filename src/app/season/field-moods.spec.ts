import { FieldView } from '../core/ambient/letter-field';
import { fieldMoodFor } from './field-moods';

const view = (t = 0): FieldView => ({ w: 1280, h: 800, t, dark: true, mouse: { x: -9e3, y: -9e3 } });

describe('fieldMoodFor', () => {
  it('should leave the everyday background alone outside the season', () => {
    expect(fieldMoodFor('2027-11-30', () => 0)).toBeNull();
    expect(fieldMoodFor('2027-01-05', () => 0)).toBeNull();
  });

  it('should have a mood for every festive day', () => {
    for (const day of ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']) {
      expect(fieldMoodFor(day, () => 0), day).not.toBeNull();
    }
  });

  it('should call the letters into line for the last minute of the year', () => {
    let left = 61_000;
    const mood = fieldMoodFor('2026-12-31', () => left);
    expect(mood?.station(0, view())).toBeNull();
    left = 59_000;
    expect(mood?.station(0, view())).not.toBeNull();
  });

  it('should let the letters sign the name, wander, and sign again on New Year\'s Day', () => {
    const mood = fieldMoodFor('2027-01-01', () => 0);
    expect(mood?.station(0, view(1_000))).not.toBeNull();
    expect(mood?.station(0, view(15_000))).toBeNull();
    expect(mood?.station(0, view(28_000))).not.toBeNull();
  });

  it('should keep the letters in line all day when work resumes', () => {
    const mood = fieldMoodFor('2027-01-04', () => 0);
    expect(mood?.station(12, view(99_000))).not.toBeNull();
  });
});
