import { importNewsSources } from "../../actions";
import { NEWS_SOURCE_IMPORT_COLUMNS, newsSourceSampleCsv } from "../../lib/news-source-csv";
import { CsvMenu } from "../csv-menu";

/** Import / Export of the news sites (see CsvMenu); `count` is how many there are now. */
export function NewsSourceCsv({ count }: { count: number }) {
  return (
    <CsvMenu
      noun="news sites"
      count={count}
      exportHref="/admin/news-sources/export"
      sampleHref={`data:text/csv;charset=utf-8,${encodeURIComponent(newsSourceSampleCsv())}`}
      sampleName="news-sites-sample.csv"
      importFile={importNewsSources}
      imported={(n: number) => `Imported ${n} news site${n === 1 ? "" : "s"}`}
      columnsHint={`Columns: ${NEWS_SOURCE_IMPORT_COLUMNS.join(", ")} (Site and Domain are required; Status is In use or Paused). “Download sample file” gives a file in the right format.`}
    />
  );
}
