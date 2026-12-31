import { getFreeDiskStorageAsync, getTotalDiskCapacityAsync } from "expo-file-system/legacy";
import { thePhonesDiskSpace } from "@ValenceMobile/platform/thePhonesDiskSpace";

jest.mock("expo-file-system/legacy", () => ({
  getFreeDiskStorageAsync: jest.fn(),
  getTotalDiskCapacityAsync: jest.fn(),
}));

describe("thePhonesDiskSpace", () => {
  it("says how big the phone’s storage is and how much of it is free", async () => {
    jest.mocked(getFreeDiskStorageAsync).mockResolvedValue(40);
    jest.mocked(getTotalDiskCapacityAsync).mockResolvedValue(128);

    expect(await thePhonesDiskSpace()).toEqual({ free: 40, total: 128 });
  });

  it("never says more is free than there is", async () => {
    jest.mocked(getFreeDiskStorageAsync).mockResolvedValue(200);
    jest.mocked(getTotalDiskCapacityAsync).mockResolvedValue(128);

    expect(await thePhonesDiskSpace()).toEqual({ free: 128, total: 128 });
  });

  it("says nothing where the phone would not say", async () => {
    jest.mocked(getFreeDiskStorageAsync).mockRejectedValue(new Error("not allowed"));
    jest.mocked(getTotalDiskCapacityAsync).mockResolvedValue(128);

    expect(await thePhonesDiskSpace()).toBeNull();
  });

  it("says nothing where the phone says it has no storage", async () => {
    jest.mocked(getFreeDiskStorageAsync).mockResolvedValue(0);
    jest.mocked(getTotalDiskCapacityAsync).mockResolvedValue(0);

    expect(await thePhonesDiskSpace()).toBeNull();
  });
});
