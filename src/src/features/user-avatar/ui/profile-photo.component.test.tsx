// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProfilePhotoComponent } from './profile-photo.component';
import { AvatarImageError } from '../lib/prepare-avatar-image';

const { prepare, setAvatar, removeAvatar } = vi.hoisted(() => ({
  prepare: vi.fn(),
  setAvatar: vi.fn(),
  removeAvatar: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => [(key: string) => key] }));
vi.mock('../lib/prepare-avatar-image', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/prepare-avatar-image')>()),
  prepareAvatarImage: prepare,
}));
vi.mock('../api/user-avatar.service', () => ({
  getUserAvatarService: vi.fn().mockResolvedValue(new Blob(['x'], { type: 'image/png' })),
  setMyAvatarService: setAvatar,
  removeMyAvatarService: removeAvatar,
  removeUserAvatarService: vi.fn(),
}));
vi.mock('@features/settings-profile', () => ({ settingsProfileQueryKeys: { myProfile: ['p'] } }));
vi.mock('@features/user-administration', () => ({ userAdministrationQueryKeys: { all: ['a'] } }));

const notify = vi.fn();

function renderBlock(avatarFileId: number | null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  URL.createObjectURL = vi.fn(() => 'blob:photo');
  URL.revokeObjectURL = vi.fn();
  return render(
    <QueryClientProvider client={client}>
      <ProfilePhotoComponent
        userId={1}
        name="Ada Lovelace"
        avatarFileId={avatarFileId}
        onNotify={notify}
      />
    </QueryClientProvider>
  );
}

const pick = async (file: File) => {
  await userEvent.upload(screen.getByLabelText('chooseLabel'), file, { applyAccept: false });
};

describe('ProfilePhotoComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prepare.mockResolvedValue(new Blob(['x'], { type: 'image/webp' }));
    setAvatar.mockResolvedValue({ avatarFileId: 2 });
    removeAvatar.mockResolvedValue({ avatarFileId: null });
  });

  it('offers to add a photo, with no remove button, when there is none (AC1)', () => {
    renderBlock(null);

    expect(screen.getByRole('button', { name: /addButton/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /removeButton/ })).toBeNull();
  });

  it('uploads the prepared image and says so (AC1, AC2)', async () => {
    renderBlock(null);

    await pick(new File(['x'], 'me.jpg', { type: 'image/jpeg' }));

    await waitFor(() => expect(notify).toHaveBeenCalledWith('success', 'updatedMessage'));
    expect(setAvatar).toHaveBeenCalledWith(expect.any(Blob), 'avatar.webp');
  });

  it('shows the reason and sends nothing when the file is refused (AC3)', async () => {
    prepare.mockRejectedValue(new AvatarImageError('tooLarge'));
    renderBlock(null);

    await pick(new File(['x'], 'big.png', { type: 'image/png' }));

    await waitFor(() => expect(notify).toHaveBeenCalledWith('error', 'problems.tooLarge'));
    expect(setAvatar).not.toHaveBeenCalled();
  });

  it('shows the API description when the upload fails (AC10)', async () => {
    setAvatar.mockRejectedValue({ description: 'Too big for the server' });
    renderBlock(null);

    await pick(new File(['x'], 'me.png', { type: 'image/png' }));

    await waitFor(() => expect(notify).toHaveBeenCalledWith('error', 'Too big for the server'));
  });

  it('asks before removing and removes only after confirming (AC4, AC5)', async () => {
    renderBlock(1);

    await userEvent.click(screen.getByRole('button', { name: /removeButton/ }));
    expect(removeAvatar).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'confirmButton' }));

    await waitFor(() => expect(notify).toHaveBeenCalledWith('success', 'removedMessage'));
    expect(removeAvatar).toHaveBeenCalledTimes(1);
  });

  it('keeps the photo when the removal is cancelled (AC5)', async () => {
    renderBlock(1);

    await userEvent.click(screen.getByRole('button', { name: /removeButton/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'cancelButton' }));

    expect(removeAvatar).not.toHaveBeenCalled();
  });
});
