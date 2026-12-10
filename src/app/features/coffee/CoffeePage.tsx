import React from 'react';
import { SimplePage } from '../forge-theme/SimplePage';
import { tr } from '../translation/tr';

// Only says thanks for now: no payment and no data yet.
export function CoffeePage() {
  return (
    <SimplePage
      title={tr('coffee.title', 'Thanks for the thought!')}
      lede={tr(
        'coffee.body',
        'Blazeroom is kept going together by the people who use the server and are part of my life. For now there is no way to donate here.'
      )}
    />
  );
}
