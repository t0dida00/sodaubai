"use client";

import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import {
  startTransition,
  useActionState,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { toast, withToast } from "@/components/ui/toast";
import { Section } from "@/components/ui/section";
import { AI_ENABLED } from "@/lib/features";
import { formatDateTime } from "@/lib/format";
import { CHECK_PLATFORMS, CHECK_PLATFORM_LABEL, type SettingsResponse } from "@/types/admin";
import {
  saveSettings,
  saveTelegramToken,
  testTelegram,
  type ActionState,
} from "../../actions";
import { Field, inputClass } from "../fields";

/**
 * Runtime settings of the pipeline. The backend validates every value and answers with the message shown here.
 * While AI_ENABLED is false the AI fields are hidden and sent back unchanged as hidden inputs.
 */
export function SettingsForm({ settings }: { settings: SettingsResponse }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    withToast(saveSettings, "Settings saved"),
    {},
  );

  // Submit without React's automatic form reset, so a rejected value stays as typed
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  return (
    <>
      <form
        onSubmit={submit}
        noValidate
        aria-label="Settings"
        className="max-w-[720px]"
      >
        <Section title="Automation" className="mt-6">
          <div className="mt-3 flex flex-col gap-3">
            {AI_ENABLED ? (
              <Toggle
                name="automationEnabled"
                defaultChecked={settings.automationEnabled}
                label="Turn on AI Automation"
              >
                When off, every worker stops: no crawling, no analysis, no
                image blurring.
              </Toggle>
            ) : (
              settings.automationEnabled && (
                <input type="hidden" name="automationEnabled" value="on" />
              )
            )}
            <Toggle
              name="crawlEnabled"
              defaultChecked={settings.crawlEnabled}
              label="Crawl new posts"
            >
              Stops only the crawler; posts already crawled are still processed.
            </Toggle>
          </div>
        </Section>

        {AI_ENABLED ? (
          <Section title="AI analysis" className="mt-10">
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Model Hugging Face"
                hint="as organization/name"
                htmlFor="hfModel"
                className="sm:col-span-2"
              >
                <input
                  id="hfModel"
                  name="hfModel"
                  defaultValue={settings.hfModel}
                  placeholder="org/model"
                  spellCheck={false}
                  className={`${inputClass} h-10 font-mono`}
                />
              </Field>
            </div>
          </Section>
        ) : (
          // AI is disabled: keep the saved model instead of clearing it on save
          <input type="hidden" name="hfModel" value={settings.hfModel} />
        )}

        <Section title="Crawling and data" className="mt-10">
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Default crawl interval"
              hint="minutes, 15–1440"
              htmlFor="defaultCrawlIntervalMinutes"
            >
              <input
                id="defaultCrawlIntervalMinutes"
                name="defaultCrawlIntervalMinutes"
                type="number"
                min={15}
                max={1440}
                step={5}
                defaultValue={settings.defaultCrawlIntervalMinutes}
                className={`${inputClass} h-10`}
              />
              <p className="text-[13px] text-muted">
                Prefilled when adding a channel.
              </p>
            </Field>
            <Field
              label="Keep search keywords"
              hint="days, 7–365"
              htmlFor="searchLogRetentionDays"
            >
              <input
                id="searchLogRetentionDays"
                name="searchLogRetentionDays"
                type="number"
                min={7}
                max={365}
                defaultValue={settings.searchLogRetentionDays}
                className={`${inputClass} h-10`}
              />
              <p className="text-[13px] text-muted">
                Older (anonymous) keywords are deleted. The privacy policy
                says 90 days.
              </p>
            </Field>
          </div>
          <fieldset className="mt-5">
            <legend className="text-[13px] font-medium text-ink">Links that can be checked</legend>
            <p className="mt-1 text-[13px] text-muted">
              The platforms &ldquo;Check&rdquo; may read a suggested post from. A link on any other site is refused at
              once, without opening a browser for it.
            </p>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
              {CHECK_PLATFORMS.map((p) => (
                <label key={p} className="flex items-center gap-2 text-[15px]">
                  <input
                    type="checkbox"
                    name="checkPlatforms"
                    value={p}
                    defaultChecked={settings.checkPlatforms.includes(p)}
                    className="size-4 accent-brand"
                  />
                  {CHECK_PLATFORM_LABEL[p]}
                </label>
              ))}
            </div>
          </fieldset>
        </Section>

        <Section title="Telegram notifications" className="mt-10">
          <p className="mt-2 text-[13px] text-muted">
            Sends a message to the editors&apos; Telegram group after every crawl (a failure at once; new
            posts with their count per label and the Relevant ones listed), when a bot is stopped, a
            channel keeps failing to crawl, Relevant posts are about to be rejected automatically, a
            revoke request arrives or posts are suggested. Messages hold counts, channel and bot names,
            links and post titles, never the rest of a post or anyone&apos;s name.
          </p>
          <div className="mt-3 flex flex-col gap-4">
            <Toggle
              name="telegramEnabled"
              defaultChecked={settings.telegramEnabled}
              label="Turn on Telegram notifications"
            >
              Messages are sent only once the bot token and the chat ID (below) are saved.
            </Toggle>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Chat ID"
                hint="group or channel that receives them"
                htmlFor="telegramChatId"
              >
                <input
                  id="telegramChatId"
                  name="telegramChatId"
                  defaultValue={settings.telegramChatId}
                  placeholder="-1001234567890"
                  spellCheck={false}
                  className={`${inputClass} h-10 font-mono`}
                />
              </Field>
              <Field
                label="Site address"
                hint="so messages link into the admin"
                htmlFor="siteUrl"
              >
                <input
                  id="siteUrl"
                  name="siteUrl"
                  type="url"
                  defaultValue={settings.siteUrl}
                  placeholder="https://sodaubai.vn"
                  spellCheck={false}
                  className={`${inputClass} h-10`}
                />
              </Field>
            </div>
          </div>
        </Section>

        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-5">
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Saving…" : "Save settings"}
          </Button>
          {state.error ? (
            <p
              role="alert"
              className="flex items-start gap-1.5 text-sm text-danger"
            >
              <WarningCircleIcon
                size={18}
                aria-hidden
                className="mt-px shrink-0"
              />
              {state.error}
            </p>
          ) : (
            settings.updatedAt && (
              <p className="text-[13px] text-muted">
                Last saved{" "}
                <time dateTime={settings.updatedAt}>
                  {formatDateTime(settings.updatedAt)}
                </time>
              </p>
            )
          )}
        </div>
      </form>
      <TelegramBot tokenSet={settings.telegramTokenSet} />
    </>
  );
}

/**
 * The bot's token, saved on its own and never shown again (the backend only says whether one is saved), and a test
 * message to check token and chat together.
 */
function TelegramBot({ tokenSet }: { tokenSet: boolean }) {
  const [token, setToken] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const run = (
    work: () => Promise<ActionState>,
    done: string,
    after?: () => void,
  ) =>
    start(async () => {
      setError(undefined);
      const result = await work();
      if (result.error) {
        setError(result.error);
        return;
      }
      after?.();
      toast(done);
    });

  return (
    <section
      aria-labelledby="telegram-bot"
      className="mt-10 max-w-[720px] border-t border-line pt-4"
    >
      <h2 id="telegram-bot" className="text-[17px] font-bold text-ink">
        Bot Telegram
      </h2>
      <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
        {tokenSet ? (
          <>
            <CheckCircleIcon
              size={16}
              weight="fill"
              aria-hidden
              className="text-brand"
            />{" "}
            A token is saved. Enter a new token to replace it.
          </>
        ) : (
          <>
            No token yet. Create a bot with @BotFather on Telegram, paste its token
            here, then add the bot to the group that receives the messages.
          </>
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => saveTelegramToken(token),
            "Token saved",
            () => setToken(""),
          );
        }}
        className="mt-3 flex flex-wrap items-end gap-3"
      >
        <Field
          label="Bot token"
          hint="saved only, never shown again"
          htmlFor="telegramToken"
          className="min-w-[280px] flex-1"
        >
          <input
            id="telegramToken"
            type="password"
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="123456789:AA…"
            spellCheck={false}
            className={`${inputClass} h-10 font-mono`}
          />
        </Field>
        <Button
          type="submit"
          variant="secondary"
          disabled={pending || !token.trim()}
        >
          Save token
        </Button>
        {tokenSet && (
          <Button
            type="button"
            variant="danger"
            disabled={pending}
            onClick={() => run(() => saveTelegramToken(""), "Token deleted")}
          >
            Delete token
          </Button>
        )}
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => run(testTelegram, "Test message sent")}
        >
          Send a test message
        </Button>
        <span className="text-[13px] text-muted">
          Uses the saved token and chat ID.
        </span>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-1.5 text-sm text-danger"
        >
          <WarningCircleIcon size={18} aria-hidden className="mt-px shrink-0" />
          {error}
        </p>
      )}
    </section>
  );
}

function Toggle({
  name,
  label,
  defaultChecked,
  children,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
  children: ReactNode;
}) {
  return (
    <label className="flex items-start gap-3">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 shrink-0 accent-brand"
      />
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="block text-[13px] text-muted">{children}</span>
      </span>
    </label>
  );
}
