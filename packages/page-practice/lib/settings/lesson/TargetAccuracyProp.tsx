import { Dir } from "@keybr/intl";
import { lessonProps } from "@keybr/lesson";
import { useSettings } from "@keybr/settings";
import {
  Description,
  Explainer,
  Field,
  FieldList,
  Icon,
  IconButton,
  Range,
  Value,
} from "@keybr/widget";
import { mdiSkipNext, mdiSkipPrevious } from "@mdi/js";
import { type ReactNode } from "react";
import { FormattedMessage } from "react-intl";

export function TargetAccuracyProp(): ReactNode {
  const { settings, updateSettings } = useSettings();
  const targetAccuracy = settings.get(lessonProps.targetAccuracy);
  const { min, max } = lessonProps.targetAccuracy;
  const set = (value: number) => {
    updateSettings(
      settings.set(
        lessonProps.targetAccuracy,
        Math.max(min, Math.min(max, value)),
      ),
    );
  };
  return (
    <>
      <FieldList>
        <Field>
          <FormattedMessage
            id="t_Target_accuracy:"
            defaultMessage="Target accuracy:"
          />
        </Field>
        <Field>
          <Range
            size={16}
            min={min}
            max={max}
            step={1}
            value={targetAccuracy}
            onChange={set}
          />
        </Field>
        <Field>
          <Dir swap="icon">
            <IconButton
              icon={<Icon shape={mdiSkipPrevious} />}
              disabled={targetAccuracy === min}
              onClick={() => {
                set(targetAccuracy - 1);
              }}
            />
            <IconButton
              icon={<Icon shape={mdiSkipNext} />}
              disabled={targetAccuracy === max}
              onClick={() => {
                set(targetAccuracy + 1);
              }}
            />
          </Dir>
        </Field>
        <Field>
          <Value value={`${targetAccuracy}%`} />
        </Field>
      </FieldList>
      <Explainer>
        <Description>
          <FormattedMessage
            id="settings.targetAccuracy.description"
            defaultMessage="In the accuracy-first mode a new letter is unlocked only when your letters reach the target accuracy. Accuracy is measured per letter over the last ten lessons and needs at least twenty key presses. Once every unlocked letter is accurate enough, lessons focus on your slowest letter to work on the target speed as a secondary goal."
          />
        </Description>
      </Explainer>
    </>
  );
}
