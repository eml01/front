/**
 * Paramètres › Général › Assistant Shyftie sends only the boxes that moved: V4 refuses the whole
 * change when a box out of the viewer's reach is sent, even unchanged.
 */

import { changedBoxes } from '.';

const saved = {
  assistantAdmin: true,
  assistantPlanner: true,
  assistantHr: true,
  assistantEmployee: false,
  legalAdmin: true,
  legalPlanner: false,
  legalHr: false,
};

describe('changedBoxes', () => {
  it('sends nothing while nothing moved', () => {
    expect(changedBoxes(saved, { ...saved })).toEqual({});
  });

  it('sends the moved boxes alone', () => {
    expect(changedBoxes(saved, { ...saved, assistantEmployee: true, legalPlanner: true })).toEqual({
      assistantEmployee: true,
      legalPlanner: true,
    });
  });
});
