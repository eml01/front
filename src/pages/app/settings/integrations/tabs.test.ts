import { featuresOfTab, integrationTabOf, legacyCategoryTab } from './tabs';
import { AccountingFeature } from './types';

const tab = (name: string, category = 'productivity') => integrationTabOf({ name, category } as AccountingFeature);

describe('integrationTabOf', () => {
  it('draws each feature in its business tab, whatever its backend category', () => {
    expect(tab('salary-solution-sync', 'data-sync')).toBe('pay');
    // a sync next to its partner's main card is not drawn
    expect(tab('ucm-sync', 'data-sync')).toBeNull();
    expect(tab('dimona', 'data-sync')).toBe('declarations');
    expect(tab('lightspeed-mail')).toBe('pos');
    expect(tab('clyo-mail')).toBe('pos');
    expect(tab('rosaly', 'data-sync')).toBe('management');
    expect(tab('dvore')).toBe('management');
    expect(tab('flexer', 'data-sync')).toBe('staffing');
    expect(tab('shyfter-api')).toBe('ai-api');
    expect(tab('shyfter-api-old')).toBe('ai-api');
    expect(tab('easy-online-horecafocus', 'pay')).toBe('pay');
    expect(tab('training-hr-specific', 'training')).toBe('training');
  });

  it('hides the excluded cards', () => {
    [
      'chift-clyo',
      'chift-trevi',
      'chift-laddition',
      'randstad',
      'tempoteam',
      'dajobs',
      'cashmag',
      'cashpad',
      'fulleapps',
      'lightspeed-k',
      'lightspeed-l',
      'point-of-sale',
      'attributes',
    ].forEach((slug) => {
      expect(tab(slug)).toBeNull();
    });
  });

  it('draws a feature it does not know by its backend category', () => {
    expect(tab('brand-new-till', 'productivity')).toBe('pos');
    expect(tab('brand-new-sync', 'data-sync')).toBe('staffing');
  });
});

describe('featuresOfTab', () => {
  it('names the mail export card « Lightspeed »', () => {
    const mail = {
      name: 'lightspeed-mail',
      category: 'productivity',
      title: 'Lightspeed (export par email)',
    } as AccountingFeature;
    expect(featuresOfTab([mail], 'pos').map((feature) => feature.title)).toEqual(['Lightspeed']);
    expect(mail.title).toBe('Lightspeed (export par email)');
  });
});

describe('legacyCategoryTab', () => {
  it('leads an old category URL to the tab of the feature it names, else the closest tab', () => {
    expect(legacyCategoryTab('productivity', 'grainz')).toBe('management');
    expect(legacyCategoryTab('productivity', null)).toBe('pos');
    expect(legacyCategoryTab('data-sync', 'chift-clyo')).toBe('staffing');
    expect(legacyCategoryTab('data-sync', null)).toBe('staffing');
  });
});
