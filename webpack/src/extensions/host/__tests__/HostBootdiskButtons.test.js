import React from 'react';
import { screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { rtlHelpers } from 'foremanReact/common/testHelpers';
import { foremanUrl } from 'foremanReact/common/helpers';
import API from 'foremanReact/redux/API/API';

import HostBootdiskButtons from '../HostBootdiskButtons';
import { HOST_DETAILS_REQUEST_KEY } from '../../constants';

jest.mock('foremanReact/common/helpers', () =>
  jest.requireActual('foremanReact/common/helpers')
);
jest.mock('foremanReact/redux/API/APISelectors', () =>
  jest.requireActual('foremanReact/redux/API/APISelectors')
);
jest.mock('foremanReact/redux/API', () =>
  jest.requireActual('foremanReact/redux/API')
);

const { renderWithStore } = rtlHelpers;

const hostId = 8;

const downloadableOptions = {
  bootdiskDownloadable: true,
  architectureName: 'x86_64',
  actions: [
    {
      title: "Host 'sppup' image",
      link: '/disks/hosts/8',
      disabled: false,
      description: null,
      icon: 'host',
    },
    {
      title: "Full host 'sppup' image",
      link: '/disks/full_hosts/8',
      disabled: true,
      description: 'Host is not in build mode',
      icon: 'full_host',
    },
    {
      title: 'Boot disk help',
      link: '/disks/help',
      icon: 'help',
    },
  ],
};

const renderButtons = () =>
  renderWithStore(<HostBootdiskButtons />, {
    API: {
      [HOST_DETAILS_REQUEST_KEY]: {
        response: { id: hostId },
      },
    },
  });

describe('HostBootdiskButtons', () => {
  beforeEach(() => {
    window.URL_PREFIX = '';
    API.get.mockReset();
  });

  it('requests boot disk actions for the current host', () => {
    API.get.mockReturnValue(new Promise(() => {}));
    renderButtons();

    expect(API.get).toHaveBeenCalledWith(
      foremanUrl(`/disks/bootdisk_options/${hostId}`),
      {},
      {}
    );
  });

  it('shows a spinner while the actions are loading', () => {
    API.get.mockReturnValue(new Promise(() => {}));
    renderButtons();

    expect(screen.getByLabelText('loading icon')).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: /Host 'sppup' image/ })
    ).not.toBeInTheDocument();
  });

  it('lists download links and disables the full host image outside build mode', async () => {
    API.get.mockResolvedValue({ data: { bootdiskOptions: downloadableOptions } });

    renderButtons();

    expect(
      await screen.findByRole('heading', { name: 'Boot disk', level: 3 })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('menuitem', { name: /Host 'sppup' image/ })
    ).toHaveAttribute('href', foremanUrl('/disks/hosts/8'));

    const fullHostImage = screen.getByRole('menuitem', {
      name: /Full host 'sppup' image/,
    });
    expect(fullHostImage).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Host is not in build mode')).toBeInTheDocument();

    expect(
      screen.getByRole('menuitem', { name: 'Boot disk help' })
    ).toHaveAttribute('href', foremanUrl('/disks/help'));
  });

  it('explains when a boot disk cannot be downloaded for the architecture', async () => {
    API.get.mockResolvedValue({
      data: {
        bootdiskOptions: {
          bootdiskDownloadable: false,
          architectureName: 'x86_64',
          actions: [],
        },
      },
    });

    renderButtons();

    expect(
      await screen.findByRole('menuitem', { name: 'Not available' })
    ).toHaveAttribute('href', '#');
    expect(
      screen.queryByRole('menuitem', { name: /Host 'sppup' image/ })
    ).not.toBeInTheDocument();
  });
});
