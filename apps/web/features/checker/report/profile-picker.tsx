import { SINGLE_TAX_PROFILES, type SingleTaxProfile } from "@unorma/shared/constants";
import styles from "./profile-picker.module.css";

const ENTITY_LABELS = { fop: "ФОП", tov: "ТОВ" } as const;

type ProfilePickerProps = {
  value: SingleTaxProfile;
  onChange: (profile: SingleTaxProfile) => void;
};

export function ProfilePicker({ value, onChange }: ProfilePickerProps) {
  return (
    <fieldset className={styles["picker"]}>
      <legend className={styles["legend"]}>Ваша група єдиного податку</legend>
      {SINGLE_TAX_PROFILES.map((profile) => (
        <label key={`${profile.entityType}-${profile.taxGroup}`} className={styles["option"]}>
          <input
            type="radio"
            name="single-tax-profile"
            checked={profile === value}
            onChange={() => onChange(profile)}
          />
          {ENTITY_LABELS[profile.entityType]}, {profile.taxGroup} група
        </label>
      ))}
    </fieldset>
  );
}
