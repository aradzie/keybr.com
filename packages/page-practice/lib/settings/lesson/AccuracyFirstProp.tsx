import { lessonProps } from "@keybr/lesson";
import { useSettings } from "@keybr/settings";
import {
  CheckBox,
  Description,
  Explainer,
  Field,
  FieldList,
} from "@keybr/widget";
import { type ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";

export function AccuracyFirstProp(): ReactNode {
  const { formatMessage } = useIntl();
  const { settings, updateSettings } = useSettings();
  return (
    <>
      <FieldList>
        <Field>
          <CheckBox
            label={formatMessage({
              id: "t_Accuracy_first",
              defaultMessage:
                "Accuracy first: unlock keys by accuracy, then train speed",
            })}
            checked={settings.get(lessonProps.guided.accuracyFirst)}
            onChange={(value) => {
              updateSettings(
                settings.set(lessonProps.guided.accuracyFirst, value),
              );
            }}
          />
        </Field>
      </FieldList>
      <Explainer>
        <Description>
          <FormattedMessage
            id="settings.accuracyFirst.description"
            defaultMessage="If this option is enabled, the target accuracy is the primary goal which unlocks new letters, and the target speed is the secondary goal. If this option is disabled, letters are unlocked by the target speed, like in the original keybr."
          />
        </Description>
      </Explainer>
    </>
  );
}
