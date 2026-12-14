import { google } from "googleapis";
import { Readable } from "stream";

// serviceAccountJson: the raw JSON string of a Google Cloud service account key
// (Admin Panel > Backup Settings). The service account must have access to the
// target Drive folder (share the folder with the service account's email).
export function getDriveClient(serviceAccountJsonString) {
  const credentials = JSON.parse(serviceAccountJsonString);
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/drive.file"],
  });
  return google.drive({ version: "v3", auth });
}

export async function uploadBufferToDrive({
  serviceAccountJsonString,
  folderId,
  fileName,
  buffer,
  mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}) {
  const drive = getDriveClient(serviceAccountJsonString);

  const stream = new Readable();
  stream.push(buffer);
  stream.push(null);

  const res = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: folderId ? [folderId] : undefined,
    },
    media: {
      mimeType,
      body: stream,
    },
    fields: "id, webViewLink",
  });

  return { fileId: res.data.id, link: res.data.webViewLink };
}
