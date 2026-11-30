export const GP_STAGE_TRIGGER_RATIO = 0.84;
export function grandPrixStageTriggerDistance(trackLength, stageIndex, routeLength) {
    return routeLength > 0 && stageIndex >= routeLength - 1 ? trackLength : trackLength * GP_STAGE_TRIGGER_RATIO;
}
export function grandPrixExpectedTotal(trackLength, stageIndex, routeLength, completedDistance) {
    const futureCuts = Math.max(0, routeLength - stageIndex - 1);
    return completedDistance + trackLength + futureCuts * trackLength * GP_STAGE_TRIGGER_RATIO;
}
//# sourceMappingURL=GrandPrixSystem.js.map