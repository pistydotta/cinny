import React from 'react';
import { Box, Scroll } from 'folds';
import { LogOut } from 'lucide-react';
import { Page, PageContent } from '../../../components/page';
import { Password } from './Password';
import { Profile } from './Profile';
import { ContactInformation } from './ContactInfo';
import { tr } from '../../translation/tr';
import { ProfileDraft } from '../../profile-description/useProfileDraft';
import { SaveBar } from '../../settings-shell';
import * as css from './account.css';

type AccountProps = {
  draft: ProfileDraft;
  onLogout: () => void;
};
export function Account({ onLogout, draft }: AccountProps) {
  return (
    <Page>
      <Box grow="Yes">
        <Scroll hideTrack visibility="Hover">
          <PageContent>
            <section>
              <Profile draft={draft} />
              <div className={css.Access}>
                <h2 className={css.AccessTitle}>
                  {tr('account_settings.access', 'Account access')}
                </h2>
                <ContactInformation />
                <Password />
              </div>
              <button type="button" className={css.Logout} data-settings-row="" onClick={onLogout}>
                <LogOut aria-hidden size="1.25em" />
                {tr('account_settings.logout', 'Log out')}
              </button>
            </section>
          </PageContent>
        </Scroll>
      </Box>
      {draft.changed && (
        <SaveBar
          saving={draft.saving}
          failed={draft.failed}
          canSave={draft.canSave}
          onSave={draft.save}
          onUndo={draft.undo}
        />
      )}
    </Page>
  );
}
