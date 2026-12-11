import { folderItem } from '@ValenceTv/music/folderItem';

const ONE = {
  folder: { id: 'f1', parentId: null, name: 'Moving' },
  folders: [],
  playlists: [],
  count: 3,
};

describe('folderItem', () => {
  it('names a folder and how many playlists it holds, and opens it where it stands', () => {
    const onOpen = jest.fn();
    const item = folderItem(ONE, onOpen);

    expect(item).toMatchObject({
      kind: 'folder',
      id: 'f1',
      title: 'Moving',
      detail: '3 playlists',
    });

    item.act?.();

    expect(onOpen).toHaveBeenCalledWith('f1');
  });
});
