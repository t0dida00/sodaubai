import { importChannels } from "../../actions";
import { CHANNEL_IMPORT_COLUMNS, channelSampleCsv } from "../../lib/channel-csv";
import { CsvMenu } from "../csv-menu";

/**
 * Import / Export of the source channels (see CsvMenu); `count` is how many there are now, `bots` the names of the
 * bot accounts (the sample file's example uses the first).
 */
export function ChannelCsv({ count, bots = [] }: { count: number; bots?: string[] }) {
  return (
    <CsvMenu
      noun="channels"
      count={count}
      exportHref="/admin/channels/export"
      sampleHref={`data:text/csv;charset=utf-8,${encodeURIComponent(channelSampleCsv(bots[0] ?? ""))}`}
      sampleName="channels-sample.csv"
      importFile={importChannels}
      imported={(n: number) => `Imported ${n} channel${n === 1 ? "" : "s"}`}
      columnsHint={`Columns: ${CHANNEL_IMPORT_COLUMNS.join(", ")} (only Channel is required; Bot is the name of a bot account as shown under Bot accounts, empty for none; Crawl interval in minutes, empty for 120). “Download sample file” gives a file in the right format.`}
    />
  );
}
