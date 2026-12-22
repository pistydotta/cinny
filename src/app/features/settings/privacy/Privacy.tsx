import React from 'react';
import { ActivityPrivacy } from '../general';
import { IgnoredUserList } from '../account/IgnoredUserList';

export function Privacy() {
  return (
    <>
      <ActivityPrivacy />
      <IgnoredUserList />
    </>
  );
}
