// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { MedicalDisclaimer } from '../src/components/ui/MedicalDisclaimer';
import { SafeMarkdown } from '../src/components/ui/SafeMarkdown';
import { Header } from '../src/components/Header';

describe('Accessibility (axe) checks on key UI components', () => {
  it('MedicalDisclaimer has no axe accessibility violations', async () => {
    const { container } = render(<MedicalDisclaimer />);
    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it('SafeMarkdown has no axe accessibility violations', async () => {
    const { container } = render(
      <SafeMarkdown content={'**Very Poor** air.\n\n* Wear an N95\n* Seal window gaps'} />
    );
    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it('Header has no axe accessibility violations', async () => {
    const { container } = render(
      <Header
        profile={null}
        currentAir={null}
        onOpenProfile={() => {}}
        onStartDemo={() => {}}
        activeTab="today"
        onChangeTab={() => {}}
      />
    );
    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });
});
