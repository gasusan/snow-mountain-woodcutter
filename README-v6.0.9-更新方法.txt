雪山の丸太割り v6.0.9 更新方法

1. ZIPを展開します。
2. GitHubリポジトリのルートにある server.js を置き換えます。
3. ZIP内の public フォルダの中身を、GitHubの public フォルダへ同じ階層で上書きします。
4. package.json / package-lock.json は変更不要です。
5. Renderのデプロイ完了後、次のURLを開き「SNOW MOUNTAIN WOODCUTTER BUILD 6.0.9」と表示されることを確認します。
   https://snow-mountain-woodcutter.onrender.com/smw-build.txt
6. ゲーム本体を開き、Ctrl + Shift + R で再読み込みします。

重要:
- Supabaseの設定ファイル public/supabase-config.js は今回変更していません。
- Supabaseのデータベースや既存セーブデータも変更していません。
- 更新後もゲームの表示がおかしい場合は、まず smw-build.txt が 6.0.9 か確認してください。
