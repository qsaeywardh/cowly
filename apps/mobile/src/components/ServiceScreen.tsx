import React from "react";
import { ConfigBanner, EmptyState, Screen } from "./ui";
export function ServiceScreen({ title, subtitle, emptyTitle, emptyBody }: {
  title: string; subtitle: string; emptyTitle: string; emptyBody: string;
}) {
  return (
    <Screen title={title} subtitle={subtitle}>
      <ConfigBanner />
      <EmptyState title={emptyTitle} body={emptyBody} />
    </Screen>
  );
}
