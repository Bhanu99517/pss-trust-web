import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import DashboardLayout from '../src/components/DashboardLayout';
import { chairmanSections, dashboardPaths, inchargeSections } from '../src/lib/dashboardRoutes';

const noop = () => {};
for (const role of ['chairman', 'super-incharge', 'incharge']) {
  const sections = role === 'chairman' ? chairmanSections : inchargeSections;
  const path = (section: keyof typeof dashboardPaths) => '/' + role + '-dashboard/' + dashboardPaths[section];
  for (const active of sections) {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={[path(active)]}>
        <Routes>
          <Route path={path(active)} element={
            <DashboardLayout loading={false} roleName={role} subtitle="" active={active}
              items={sections.map(id => ({id}))} onRefresh={noop} onSettings={noop} onSignOut={noop}>
              <div />
            </DashboardLayout>
          } />
        </Routes>
      </MemoryRouter>
    );
    for (const section of sections) {
      assert.ok(html.includes('href="' + path(section) + '"'), path(section));
    }
    const current = html.match(/<a [^>]*aria-current="page"[^>]*>/g);
    assert.equal(current?.length, 1);
    assert.ok(current[0].includes('href="' + path(active) + '"'));
  }
}
assert.equal(dashboardPaths.students, 'Students');
console.log('PASS: all 15 dashboard pages link to their sibling sections and highlight the current page.');
