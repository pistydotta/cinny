import React, { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scroll } from 'folds';
import { Page, PageContent } from '../../components/page';
import { getHomePath } from '../../pages/pathUtils';
import { PageHeader } from './PageHeader';
import * as css from './pageKit.css';

type SimplePageProps = {
  title: ReactNode;
  // One line under the title saying what the page is for.
  lede?: ReactNode;
  children?: ReactNode;
};

// A page with no tabs (Ajuda e feedback, Sobre, Entrar com código…): the big title over a
// hairline, like Visão geral, then one column. On a phone its back button returns to Home.
export function SimplePage({ title, lede, children }: SimplePageProps) {
  const navigate = useNavigate();

  return (
    <Page>
      <Scroll hideTrack visibility="Hover">
        <PageContent>
          <div className={css.SimpleColumn}>
            <PageHeader title={title} onBack={() => navigate(getHomePath())} />
            {lede && <p className={css.Lede}>{lede}</p>}
            {children}
          </div>
        </PageContent>
      </Scroll>
    </Page>
  );
}
