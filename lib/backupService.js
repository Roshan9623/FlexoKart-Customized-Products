import ExcelJS from "exceljs";
import { connectDB } from "./db";
import Order from "./models/Order";
import Visit from "./models/Visit";
import ExportLog from "./models/ExportLog";
import { uploadBufferToDrive } from "./googleDrive";
import { getOrCreateSettings } from "./settings";

// Even if "delete after export" is on, we only ever delete orders that are
// fully finished (delivered/cancelled) - active orders (pending/confirmed/
// shipped/abandoned) always stay in the live database so order tracking,
// the admin orders list, and abandoned-checkout follow-ups keep working.
const SAFE_TO_DELETE_STATUSES = ["delivered", "cancelled"];

export async function runBackupExport({ triggeredBy = "manual" } = {}) {
  await connectDB();
  const settings = await getOrCreateSettings(false); // real mongoose doc - we call .save() on it below

  if (!settings?.googleDrive?.connected || !settings?.googleDrive?.serviceAccountJson) {
    throw new Error("Google Drive is not connected in Admin > Backup settings yet.");
  }

  const deleteAfterExport = settings?.autoExport?.deleteAfterExport !== false; // default true

  // The sheet always contains every order currently in the database.
  const allOrders = await Order.find({}).sort({ createdAt: -1 }).lean();
  const visitsToArchive = await Visit.find({}).lean();

  const workbook = new ExcelJS.Workbook();

  const ordersSheet = workbook.addWorksheet("Orders");
  ordersSheet.columns = [
    { header: "Order Number", key: "orderNumber", width: 20 },
    { header: "Customer Name", key: "customerName", width: 22 },
    { header: "Phone", key: "phone", width: 16 },
    { header: "Email", key: "email", width: 24 },
    { header: "City", key: "city", width: 16 },
    { header: "State", key: "state", width: 16 },
    { header: "Gender", key: "gender", width: 12 },
    { header: "Payment Method", key: "paymentMethod", width: 16 },
    { header: "Payment Status", key: "paymentStatus", width: 14 },
    { header: "Status", key: "status", width: 14 },
    { header: "Items", key: "items", width: 40 },
    { header: "Total", key: "total", width: 12 },
    { header: "Advance Paid", key: "advanceAmount", width: 12 },
    { header: "Balance On Delivery", key: "balanceAmount", width: 16 },
    { header: "Created At", key: "createdAt", width: 22 },
  ];
  allOrders.forEach((o) => {
    ordersSheet.addRow({
      orderNumber: o.orderNumber,
      customerName: o.address?.fullName,
      phone: o.address?.phone,
      email: o.address?.email || "",
      city: o.address?.city,
      state: o.address?.state,
      gender: o.gender || "unspecified",
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      status: o.status,
      items: (o.items || []).map((i) => `${i.title} x${i.qty}`).join(", "),
      total: o.total,
      advanceAmount: o.advanceAmount || 0,
      balanceAmount: o.balanceAmount || 0,
      createdAt: o.createdAt ? new Date(o.createdAt).toLocaleString("en-IN") : "",
    });
  });

  const visitsSheet = workbook.addWorksheet("Visits");
  visitsSheet.columns = [
    { header: "Day", key: "day", width: 14 },
    { header: "Page", key: "page", width: 30 },
    { header: "Session", key: "sessionId", width: 26 },
    { header: "Created At", key: "createdAt", width: 22 },
  ];
  visitsToArchive.forEach((v) => {
    visitsSheet.addRow({
      day: v.day,
      page: v.page,
      sessionId: v.sessionId,
      createdAt: v.createdAt ? new Date(v.createdAt).toLocaleString("en-IN") : "",
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const fileName = `flexokart-orders-${new Date().toISOString().slice(0, 10)}-${Date.now()}.xlsx`;

  let log;
  try {
    const { fileId, link } = await uploadBufferToDrive({
      serviceAccountJsonString: settings.googleDrive.serviceAccountJson,
      folderId: settings.googleDrive.folderId,
      fileName,
      buffer,
    });

    let deletedOrderCount = 0;
    if (deleteAfterExport) {
      const deletableIds = allOrders
        .filter((o) => SAFE_TO_DELETE_STATUSES.includes(o.status))
        .map((o) => o._id);
      if (deletableIds.length) {
        await Order.deleteMany({ _id: { $in: deletableIds } });
        deletedOrderCount = deletableIds.length;
      }
      const visitIds = visitsToArchive.map((v) => v._id);
      if (visitIds.length) await Visit.deleteMany({ _id: { $in: visitIds } });
    }

    settings.autoExport.lastRunAt = new Date();
    await settings.save();

    log = await ExportLog.create({
      fileName,
      driveFileId: fileId,
      driveLink: link,
      ordersExported: allOrders.length,
      visitsExported: visitsToArchive.length,
      ordersDeleted: deletedOrderCount,
      triggeredBy,
      status: "success",
    });
  } catch (err) {
    log = await ExportLog.create({
      fileName,
      ordersExported: 0,
      visitsExported: 0,
      triggeredBy,
      status: "failed",
      error: err.message,
    });
    throw err;
  }

  return log;
}
