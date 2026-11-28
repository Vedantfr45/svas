// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { MedicalDisclaimer } from '../src/components/ui/MedicalDisclaimer';
import { SafeMarkdown } from '../src/components/ui/SafeMarkdown';
import { Header } from '../src/components/Header';
import { ImpactScreen } from '../src/components/screens/ImpactScreen';
import { ActionItem } from '../src/types';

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

  it('ImpactScreen checkboxes have accessible names and no axe violations', async () => {
    const sampleActions: ActionItem[] = [
      {
        id: 'wear-n95-commute',
        title: 'Wear Certified N95/N99 Mask During Commute',
        category: 'protection',
        description: 'Fit-tested N95 respirator.',
        why: 'Filters roadside PM2.5.',
        impactUgM3: 140,
        co2SavedKg: 0,
        protects: 'Commuter',
        completed: false,
      },
      {
        id: 'wet-mop-surfaces',
        title: 'Wet-Mop Floors (Strictly No Dry Sweeping)',
        category: 'indoor',
        description: 'Damp microfiber mop.',
        why: 'Avoids dust resuspension.',
        impactUgM3: 65,
        co2SavedKg: 0,
        protects: 'Kids',
        completed: true,
      },
    ];

    const { container, getAllByRole } = render(
      <ImpactScreen
        actions={sampleActions}
        onToggleAction={() => {}}
        onResetActions={() => {}}
      />
    );

    const checkboxes = getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0].getAttribute('aria-label')).toBe(
      'Mark "Wear Certified N95/N99 Mask During Commute" as done'
    );
    expect(checkboxes[1].getAttribute('aria-label')).toBe(
      'Mark "Wet-Mop Floors (Strictly No Dry Sweeping)" as not done'
    );

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });
});
