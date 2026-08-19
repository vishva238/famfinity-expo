export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainStackParamList = {
  Tabs: undefined;
  ListDetail: { listId: string; listName: string };
  Profile: undefined;
};

export type MainTabParamList = {
  Lists: undefined;
  Chat: undefined;
  Calendar: undefined;
  Documents: undefined;
  Location: undefined;
};
