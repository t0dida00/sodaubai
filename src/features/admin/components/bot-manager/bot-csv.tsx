"use client";

import { importBots } from "../../actions";
import { BOT_IMPORT_COLUMNS, BOT_REQUIRED_COLUMNS, BOT_SAMPLE_CSV } from "../../lib/bot-csv";
import { CsvMenu } from "../csv-menu";

/** The sample file, offered without a request. */
const SAMPLE_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(BOT_SAMPLE_CSV)}`;

/**
 * Import / Export of the crawler accounts (see CsvMenu): the export is built by the backend; imported accounts start
 * paused. Never a password or a cookie: secret_ref only names the secret on the crawler machine.
 */
export function BotCsv({ count }: { count: number }) {
  return (
    <CsvMenu
      noun="bot accounts"
      count={count}
      exportHref="/admin/bots/export"
      sampleHref={SAMPLE_HREF}
      sampleName="bot-accounts-sample.csv"
      importFile={importBots}
      imported={(n) => `Imported ${n} account${n === 1 ? "" : "s"} (paused)`}
      columnsHint={
        <>
          Columns: {BOT_IMPORT_COLUMNS.join(", ")} ({BOT_REQUIRED_COLUMNS.join(" and ")} are required). Never a
          password or a cookie: Secret is only the secret&apos;s name on the crawler machine. “Download sample file”
          gives a file in the right format.
        </>
      }
    />
  );
}
