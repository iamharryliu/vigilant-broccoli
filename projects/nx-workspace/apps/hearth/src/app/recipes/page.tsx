'use client';

import { Suspense } from 'react';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import {
  PAGE_BODY_HEIGHT_CLASS,
  PAGE_PADDING_CLASS,
} from '../../lib/page-layout';
import { RecipeList } from '../kitchen-planner/RecipeList';

export default function RecipesPage() {
  usePageTitle(PAGE_TITLES.RECIPES);
  return (
    <div className={PAGE_PADDING_CLASS}>
      <div className={PAGE_BODY_HEIGHT_CLASS}>
        <Suspense fallback={null}>
          <RecipeList />
        </Suspense>
      </div>
    </div>
  );
}
