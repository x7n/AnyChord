export async function replayDuringFeedback(page, button, delay, fail) {
  await button.evaluate((control, fail) => {
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = function () {
      AudioContext.prototype.resume = resume;
      if (fail) return Promise.reject(new Error("Audio unavailable"));
      return new Promise((resolve) => { window.resumeReplay = resolve; });
    };
    control.click();
    if (AudioContext.prototype.resume !== resume) throw Error("Replay did not request audio");
  }, fail);
  await page.clock.fastForward(350);
  if (!fail) await page.evaluate(() => window.resumeReplay());
  await page.clock.fastForward(delay - 550);
}
