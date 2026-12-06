# Spec Delta

## ADDED Requirements

### Requirement: Optional storage-device inventory

daemon MUST expose a read-only inventory of Linux block-device entities for the storage subsystem view. When sysfs is mounted and readable, daemon MUST use its block-device class entries to identify kernel-visible block devices and partitions, their kernel names, major:minor identities, and only those parent/stacking relationships explicitly exported by sysfs. daemon MUST NOT classify a device as physical solely from its name or from the absence of a known virtual-device marker. A sysfs device-tree parent relationship MUST NOT be represented as an I/O data-flow edge.

daemon MUST join inventory entries to `/proc/diskstats` metrics by major:minor identity. `disk.*` values MUST remain attached to the matching block-device entity; inventory presence MUST NOT create performance values or imply that an entity has current I/O.

If sysfs is absent, unreadable, or partially unavailable, daemon MUST continue starting and collecting procfs metrics. It MUST expose any block-device entities still visible in `/proc/diskstats` with unknown topology/type, report inventory status as `unsupported`, `permission_denied`, `partial`, or `ok` as appropriate, and MUST NOT infer parentage from device names. An inventory scan failure MUST NOT block or delay the regular procfs sampling loop or HTTP service.

The inventory MUST be available through an authenticated, read-only `/api/v1/devices` snapshot endpoint and its availability and refresh interval MUST be reported in capabilities. The snapshot MUST include an observation uptime and explicit completeness/status information. Device discovery MUST run at daemon startup and refresh every 10 seconds by default. `--device-scan-interval` MUST configure a refresh interval from 1 through 3600 seconds. Each scan MUST accept no more than 4096 entities, and the serialized snapshot MUST be limited to 1 MiB. When either limit is reached, daemon MUST return the available subset and mark the inventory incomplete. The inventory MUST be held only in bounded memory and MUST NOT be persisted on the device.

Inventory responses MUST NOT expose serial numbers, WWNs, filesystem contents, or caller-selected filesystem paths. Device names and relationships MUST be treated as metadata, not performance measurements.

#### Scenario: Sysfs inventory available
- **WHEN** daemon can read sysfs block-device entries and `/proc/diskstats`
- **THEN** `/api/v1/devices` returns the discovered block devices and partitions with major:minor identities, explicit sysfs relationships, and matched diskstats entity identifiers where available
- **AND** only procfs metric samples for a matching major:minor entity appear as performance values

#### Scenario: Sysfs unavailable
- **WHEN** sysfs is not mounted or cannot be read
- **THEN** daemon remains operational and reports the inventory as unavailable
- **AND** diskstats entities remain available with unknown device type and without inferred topology

#### Scenario: Partial device discovery
- **WHEN** some sysfs entries disappear or become unreadable during a scan
- **THEN** daemon returns the readable entries, marks the inventory partial with diagnostics, and continues procfs sampling

#### Scenario: Device changes after startup
- **WHEN** a block device or partition is added or removed after daemon startup
- **THEN** the next bounded inventory refresh reflects the change and `/api/v1/devices` returns the new snapshot without restarting daemon

#### Scenario: Inventory identity and metric join
- **WHEN** a sysfs device name differs from a previously observed name but its major:minor identity is unchanged
- **THEN** metric association uses major:minor identity and MUST NOT join by display name alone

#### Scenario: Storage graph device rendering
- **WHEN** the frontend receives a device inventory snapshot
- **THEN** it renders the discovered block-device entities in the storage diagram's Physical Devices area, distinguishes partitions and explicit stacking relations from ordinary device hierarchy, and does not interpret structural relations as measured I/O flow
- **AND** when inventory is unavailable it may render procfs device entities without topology and shows the inventory status
